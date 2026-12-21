import { eq } from 'drizzle-orm'
import { buildWarnings } from '@/lib/dashboard/warning'
import { bearerCronCocok } from '@/lib/notifikasi/cron-secret'
import { kunciIdempotensi, tanggalWib } from '@/lib/notifikasi/idempotensi-cron'
import { db } from '@/lib/server/db.server'
import { cronNotifikasiTerkirim } from '@/lib/schema/schema'
import { konfigurasiWebPush, kirimPushKeSemua } from './push.server'
import type { HasilKirimPush, PushPayload } from './push.server'
import { ambilNotifikasiData } from './data.server'

export interface HasilCronNotifikasi extends HasilKirimPush {
  peringatan: number
  kritis: number
  dilewati: boolean
  alasan?: string
}

export function secretCronCocok(request: Request): boolean {
  return bearerCronCocok(
    request.headers.get('authorization'),
    process.env.CRON_SECRET,
  )
}

export async function jalankanCronNotifikasi(): Promise<HasilCronNotifikasi> {
  const data = await ambilNotifikasiData()
  const warnings = buildWarnings(data)
  const kritis = warnings.filter((w) => w.severity === 'critical').length

  const dasar = { peringatan: warnings.length, kritis, terkirim: 0, gagal: 0 }

  if (warnings.length === 0) {
    return { ...dasar, dilewati: true, alasan: 'tidak ada peringatan aktif' }
  }
  if (!konfigurasiWebPush()) {
    return {
      ...dasar,
      dilewati: true,
      alasan: 'VAPID tidak valid atau belum diisi',
    }
  }

  const hari = tanggalWib()
  const kunci = kunciIdempotensi(
    hari,
    warnings.map((w) => w.id),
  )

  // Klaim atomik via ON CONFLICT DO NOTHING agar dua cron paralel tidak menggandakan push.
  const klaim = await db
    .insert(cronNotifikasiTerkirim)
    .values({ kunci, hari })
    .onConflictDoNothing()
    .returning({ kunci: cronNotifikasiTerkirim.kunci })

  if (klaim.length === 0) {
    return {
      ...dasar,
      dilewati: true,
      alasan: 'peringatan ini sudah dikirim hari ini',
    }
  }

  const payload: PushPayload = {
    title:
      kritis > 0 ? 'PWS: ada peringatan kritis' : 'PWS: ringkasan peringatan',
    body: `${warnings.length} peringatan aktif (${kritis} kritis). Ketuk untuk melihat detail.`,
    url: '/notifikasi',
  }

  let hasil: HasilKirimPush
  try {
    hasil = await kirimPushKeSemua(payload)
  } catch (err) {
    // Lepas klaim saat gagal total agar retry berikutnya tetap boleh mencoba.
    await lepasKlaim(kunci)
    throw err
  }

  if (hasil.terkirim === 0) {
    // Tidak ada perangkat yang menerima, jadi lepas klaim agar pengiriman berikutnya tidak terblokir.
    await lepasKlaim(kunci)
    return { ...dasar, ...hasil, dilewati: false }
  }

  await db
    .update(cronNotifikasiTerkirim)
    .set({ terkirim: hasil.terkirim })
    .where(eq(cronNotifikasiTerkirim.kunci, kunci))
    .catch((err) => {
      // Jangan gagalkan cron setelah push terkirim agar retry tidak menggandakan notifikasi.
      console.error('[cron] gagal memperbarui penanda terkirim', err)
    })

  return { ...dasar, ...hasil, dilewati: false }
}

async function lepasKlaim(kunci: string): Promise<void> {
  await db
    .delete(cronNotifikasiTerkirim)
    .where(eq(cronNotifikasiTerkirim.kunci, kunci))
    .catch((err) => {
      console.error('[cron] gagal melepas klaim idempotensi', err)
    })
}
