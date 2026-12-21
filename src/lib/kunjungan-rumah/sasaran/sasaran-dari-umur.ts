import type { SasaranKey } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-form'

export const BATAS_REMAJA = 18
export const BATAS_DEWASA = 59
export const BATAS_REMAJA_Bawah = 6

function tanggalKalenderSah(nilai: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return false
  const [tahun, bulan, hari] = nilai.split('-').map(Number)
  if (!tahun || !bulan || !hari || bulan < 1 || bulan > 12 || hari < 1)
    return false
  const kabisat = tahun % 4 === 0 && (tahun % 100 !== 0 || tahun % 400 === 0)
  const hariPerBulan = [
    31,
    kabisat ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ]
  return hari <= hariPerBulan[bulan - 1]!
}

export function umurTahun(tglLahir: string, ref: string): number | null {
  if (!tanggalKalenderSah(tglLahir)) return null
  if (!tanggalKalenderSah(ref)) return null
  const [by, bm, bd] = tglLahir.split('-').map(Number)
  const [ry, rm, rd] = ref.split('-').map(Number)
  if (!by || !bm || !bd || !ry || !rm || !rd) return null
  const umur = ry - by - (rm < bm || (rm === bm && rd < bd) ? 1 : 0)
  return umur >= 0 ? umur : null
}

// Batas 6/18/59 mengikuti sasaranGroup di rekap-kunjungan-rumah.ts (bukan label template ">60").
// Umur < 6 thn dikembalikan null karena bayi vs balita butuh presisi bulan; kader memilih manual.
export function sasaranDariTglLahir(
  tglLahir: string,
  ref: string,
): SasaranKey | null {
  const umur = umurTahun(tglLahir, ref)
  if (umur === null) return null
  if (umur < BATAS_REMAJA_Bawah) return null
  if (umur <= BATAS_REMAJA) return 'remaja'
  if (umur <= BATAS_DEWASA) return 'dewasa'
  return 'lansia'
}
