import { db } from '@/lib/server/db.server'
import { auditLogs } from '@/lib/schema/schema'
import { maskNik } from '@/lib/service/form-builder/masking-nik'

export type AksiAudit =
  'create' | 'read' | 'update' | 'delete' | 'publish' | 'login' | 'logout'

export interface CatatanAudit {
  userId?: string | null
  aksi: AksiAudit
  entitas: string
  entitasId?: string | null
  nik?: string | null
  sebelum?: unknown
  sesudah?: unknown
  ip?: string | null
}

const KOLOM_SENSITIF = new Set([
  'nik',
  'pinHash',
  'passwordHash',
  'password',
  'token',
  'value',
  'payload',
])

function bersihkan(nilai: unknown): unknown {
  if (nilai === null || nilai === undefined) return null
  if (Array.isArray(nilai)) return nilai.map(bersihkan)
  if (typeof nilai !== 'object') return nilai

  const keluar: Record<string, unknown> = {}
  for (const [kunci, isi] of Object.entries(nilai as Record<string, unknown>)) {
    if (KOLOM_SENSITIF.has(kunci)) {
      keluar[kunci] =
        kunci === 'nik' && typeof isi === 'string'
          ? maskNik(isi)
          : '[disembunyikan]'
      continue
    }
    keluar[kunci] = bersihkan(isi)
  }
  return keluar
}

// Sengaja tidak menerima tx pemanggil agar jejak audit tetap tercatat meski transaksi bisnis dibatalkan.
export async function catatAudit(catatan: CatatanAudit): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      userId: catatan.userId ?? null,
      aksi: catatan.aksi,
      entitas: catatan.entitas,
      entitasId: catatan.entitasId ?? null,
      nikMasked: catatan.nik ? maskNik(catatan.nik) : null,
      sebelum: bersihkan(catatan.sebelum),
      sesudah: bersihkan(catatan.sesudah),
      ip: catatan.ip ?? null,
    })
  } catch (err) {
    // Jangan lempar error agar kegagalan audit tidak membatalkan operasi utama.
    console.error('[audit] gagal menulis jejak audit', {
      entitas: catatan.entitas,
      entitasId: catatan.entitasId,
      aksi: catatan.aksi,
      pesan: err instanceof Error ? err.message : String(err),
    })
  }
}
