/**
 * Warna semantik prioritas bersama untuk grafik dan daftar prioritas
 * (drawer dashboard maupun tab Prioritas di /laporan).
 */
const WARNA_PRIORITAS_BAWAAN: Record<string, string> = {
  ODGJ: 'var(--color-chip-prio-odgj-text)',
  'Bumil Risti': 'var(--color-chip-prio-bumil-text)',
  'Balita Risti': 'var(--color-chip-prio-balita-text)',
  TB: 'var(--color-chip-prio-tb-text)',
  Stunting: 'var(--color-chip-prio-stunt-text)',
}

/** Palet cadangan untuk prioritas custom di luar 5 kode bawaan agar tiap irisan tetap terbedakan. */
const WARNA_PRIORITAS_CADANGAN = [
  'var(--color-chart)',
  'teal.6',
  'indigo.6',
  'orange.6',
  'cyan.6',
  'grape.6',
] as const

export const WARNA_TANPA_PRIORITAS = 'var(--color-muted)'
export const WARNA_BELUM_DIKUNJUNGI = 'var(--color-line)'

export function warnaPrioritas(kode: string, urutanCadangan = 0): string {
  return (
    WARNA_PRIORITAS_BAWAAN[kode] ??
    WARNA_PRIORITAS_CADANGAN[urutanCadangan % WARNA_PRIORITAS_CADANGAN.length]!
  )
}
