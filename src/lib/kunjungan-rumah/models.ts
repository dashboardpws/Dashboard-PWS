import type { SasaranKey } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-form'

export interface AnggotaKeluarga {
  id: string
  nama: string
  nik: string
  tglLahir: string
  jk: string
  hubKK: string
  statusKawin: string
  pendidikan: string
  pekerjaan: string
  hadir: boolean
  [key: string]: string | boolean
}

export interface PenilaianForm {
  id: string
  anggotaId: string
  sasaran: SasaranKey
  values: Record<string, string>
  checks: Record<string, boolean>
  prioritas: string[]
}

export interface MasalahTindak {
  id: string
  anggotaId?: string
  nama: string
  nik: string
  tglLahir: string
  alamat: string
  telepon: string
  masalah: string
  tindakLanjut: string
  [key: string]: string | undefined
}

export interface KeluargaInfo {
  tglPengumpulan: string
  alamat: string
  kelurahan: string
  kecamatan: string
  kabKota: string
  provinsi: string
  hpKK: string
  puskesmas: string
  pustu: string
  posyandu: string
  namaKK: string
  /** NIK 16 digit untuk satu warga yang dihitung sebagai sasaran utama kunjungan ini. */
  nik: string
  petugasId: string
  petugasNama: string
  [key: string]: string
}

export interface Sanitasi {
  jkn: boolean
  jenisAir: string
  jambanSaniter: string
  ventilasi: boolean
  odgj: boolean
  tbc: boolean
  hipertensi: boolean
  dm: boolean
  [key: string]: boolean | string
}

export interface KunjunganRumahFoto {
  id: string
  name: string
  path?: string
  /** Hanya untuk pratinjau; tidak disimpan. */
  fileUrl?: string
  /** Pratinjau pra-upload atau record lawas; tidak disimpan untuk record baru. */
  dataUrl?: string
  caption: string
  takenAt: string
}

export function sanField(
  rec: Sanitasi,
  id: string,
): boolean | string | undefined {
  return rec[id]
}
