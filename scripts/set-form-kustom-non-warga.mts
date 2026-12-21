import 'dotenv/config'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '../src/lib/server/db.server'
import { forms } from '../src/lib/schema/schema'
import { pastikanDatabaseUji } from '../src/lib/uji/validasi-database-uji'

async function hitung(): Promise<
  Array<{ nama: string; kode: string | null; wajib: boolean }>
> {
  const baris = await db
    .select({
      nama: forms.nama,
      kode: forms.kode,
      wajib: forms.subjekWargaWajib,
    })
    .from(forms)
    .where(isNull(forms.kode))
    .orderBy(forms.nama)

  return baris.map((b) => ({ nama: b.nama, kode: b.kode, wajib: b.wajib }))
}

async function main(): Promise<void> {
  pastikanDatabaseUji('skrip set-non-warga')

  const sebelum = await hitung()
  const akanBerubah = sebelum.filter((f) => f.wajib)

  console.log(`Form Form Builder (kode IS NULL): ${sebelum.length}`)
  for (const f of sebelum) {
    console.log(`  - ${f.nama} · subjek_warga_wajib=${f.wajib}`)
  }

  if (akanBerubah.length === 0) {
    console.log('Tidak ada form yang perlu diubah. Selesai.')
    return
  }

  await db
    .update(forms)
    .set({ subjekWargaWajib: false })
    .where(and(isNull(forms.kode), eq(forms.subjekWargaWajib, true)))

  const sesudah = await hitung()
  const tersisa = sesudah.filter((f) => f.wajib)

  console.log(`Diubah: ${akanBerubah.length} form.`)
  if (tersisa.length > 0) {
    console.error(
      `MASIH ada form yang true: ${tersisa.map((f) => f.nama).join(', ')}`,
    )
    process.exitCode = 1
    return
  }
  console.log('Semua form Form Builder sekarang tidak mewajibkan warga.')
}

await main()
