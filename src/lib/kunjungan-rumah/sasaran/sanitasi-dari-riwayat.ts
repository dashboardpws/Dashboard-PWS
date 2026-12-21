import type { Sanitasi } from '@/lib/kunjungan-rumah/models'

const DARI_CHECKBOX = [
  { field: 'jkn', kolom: 'kepesertaanJkn' },
  { field: 'odgj', kolom: 'diagnosisOdgj' },
  { field: 'tbc', kolom: 'diagnosisTbParu' },
  { field: 'hipertensi', kolom: 'diagnosisHipertensi' },
] as const

const KUNCI_NILAI = (v: string) => v.trim().toLowerCase().replace(/\s+/g, ' ')

const PETA_JAMBAN: Record<string, string> = {
  kloset: 'Kloset',
  closet: 'Kloset',
  'water closet': 'Kloset',
  wc: 'Kloset',
  'leher angsa': 'Leher angsa',
  'leher angsa/flushing': 'Leher angsa',
  plengseran: 'Plengseran',
  'plengseran/terang': 'Plengseran',
  cemplung: 'Cemplung',
}

const PETA_AIR: Record<string, string> = {
  'sumur terlindung': 'Sumur terlindung',
  'sumur terlindung/tertutup': 'Sumur terlindung',
  sumur: 'Sumur terlindung',
  'ledeng/pdam': 'Ledeng/PDAM',
  pdam: 'Ledeng/PDAM',
  ledeng: 'Ledeng/PDAM',
  'sumur pompa': 'Sumur pompa',
  pompa: 'Sumur pompa',
  'sumur pompa/tertutup': 'Sumur pompa',
  'mata air terlindung': 'Mata air terlindung',
  'mata air': 'Mata air terlindung',
  'sumur terbuka': 'Sumur terbuka',
  'air sungai': 'Air sungai',
  sungai: 'Air sungai',
  'danau / telaga': 'Danau / telaga',
  danau: 'Danau / telaga',
  telaga: 'Danau / telaga',
  lainnya: 'Lainnya',
  lain: 'Lainnya',
}

export type PatchSanitasi = Partial<Sanitasi>

export function patchSanitasiDariRiwayat(
  ada: boolean,
  nilai: Record<string, unknown>,
): PatchSanitasi {
  if (!ada) return {}

  const patch: PatchSanitasi = {}

  for (const { field, kolom } of DARI_CHECKBOX) {
    const v = nilai[kolom]
    // null di tabel impor berarti "tidak diperiksa", bukan false.
    if (typeof v !== 'boolean') continue
    patch[field] = v
  }

  const jamban = nilai.jenisJambanSaniter
  if (typeof jamban === 'string') {
    patch.jambanSaniter = PETA_JAMBAN[KUNCI_NILAI(jamban)] ?? ''
  }

  const air = nilai.jenisSumberAirTerlindung
  if (typeof air === 'string') {
    patch.jenisAir = PETA_AIR[KUNCI_NILAI(air)] ?? ''
  }

  return patch
}

// Abaikan false karena tak bisa dibedakan dari belum disentuh; ventilasi/dm hanya ada di record KR.
export function patchSanitasiDariRecordKR(sanitasi: unknown): PatchSanitasi {
  if (!sanitasi || typeof sanitasi !== 'object' || Array.isArray(sanitasi))
    return {}
  const rec = sanitasi as Record<string, unknown>
  const patch: PatchSanitasi = {}

  for (const { field } of DARI_CHECKBOX) {
    if (rec[field] === true) patch[field] = true
  }
  if (rec.ventilasi === true) patch.ventilasi = true
  if (rec.dm === true) patch.dm = true

  if (typeof rec.jambanSaniter === 'string' && rec.jambanSaniter)
    patch.jambanSaniter = rec.jambanSaniter
  if (typeof rec.jenisAir === 'string' && rec.jenisAir)
    patch.jenisAir = rec.jenisAir

  return patch
}

export function gabungPatchSanitasi(
  sekarang: Sanitasi,
  ...patch: PatchSanitasi[]
): Sanitasi {
  const hasil: Sanitasi = { ...sekarang }
  for (const p of patch) {
    for (const [key, nilai] of Object.entries(p)) {
      if (nilai !== undefined) hasil[key] = nilai
    }
  }
  return hasil
}
