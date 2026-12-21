import {
  AGAMA_VALUES,
  FAS_KES_VALUES,
  HUBUNGAN_KELUARGA_VALUES,
  JENIS_KELAMIN_VALUES,
  PEKERJAAN_VALUES,
  PENDIDIKAN_VALUES,
  STATUS_KAWIN_VALUES,
} from '@/lib/enum-values'
import { TIPE_BUTUH_OPSI } from './validasi'
import type { TipeField } from './validasi'

export type KelompokSumber =
  'Kategori warga' | 'Petugas & fasilitas' | 'Data warga' | 'Saran'

export interface SumberOpsi {
  type: string
  key: string
  label: string
  kelompok: KelompokSumber
  perluServer: boolean
  tipeField?: readonly string[]
  kolom?: KolomWarga
}

export type KolomWarga = 'nama_art' | 'nama_kk' | 'nik'

export const SUMBER_CARI_WARGA = 'cari_warga'

export const WARGA_KEYS = [
  'kelurahan',
  'kecamatan',
  'nama_art',
  'alamat',
  'jenis_jamban_saniter',
  'jenis_sumber_air_terlindung',
] as const

export type WarnaKey = (typeof WARGA_KEYS)[number]

export const BATAS_NILAI_DISTINCT = 300

// Enum profil warga dan jenis fasilitas bersifat pilih-satu, sehingga tidak cocok untuk checkbox multi-pilihan.
const TIPE_ENUM_OPSI: readonly string[] = ['select', 'radio']
const TIPE_DINAMIS_OPSI: readonly string[] = ['select']

export const SUMBER_OPSI: readonly SumberOpsi[] = [
  {
    type: 'enum',
    key: 'agama',
    label: 'Agama',
    kelompok: 'Kategori warga',
    perluServer: false,
    tipeField: TIPE_ENUM_OPSI,
  },
  {
    type: 'enum',
    key: 'jenis_kelamin',
    label: 'Jenis kelamin',
    kelompok: 'Kategori warga',
    perluServer: false,
    tipeField: TIPE_ENUM_OPSI,
  },
  {
    type: 'enum',
    key: 'pendidikan',
    label: 'Pendidikan',
    kelompok: 'Kategori warga',
    perluServer: false,
    tipeField: TIPE_ENUM_OPSI,
  },
  {
    type: 'enum',
    key: 'pekerjaan',
    label: 'Pekerjaan',
    kelompok: 'Kategori warga',
    perluServer: false,
    tipeField: TIPE_ENUM_OPSI,
  },
  {
    type: 'enum',
    key: 'status_kawin',
    label: 'Status kawin',
    kelompok: 'Kategori warga',
    perluServer: false,
    tipeField: TIPE_ENUM_OPSI,
  },
  {
    type: 'enum',
    key: 'hubungan_keluarga',
    label: 'Hubungan dalam keluarga',
    kelompok: 'Kategori warga',
    perluServer: false,
    tipeField: TIPE_ENUM_OPSI,
  },

  {
    type: 'users',
    key: 'petugas',
    label: 'Nama petugas (akun aktif)',
    kelompok: 'Petugas & fasilitas',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },
  {
    type: 'faskes',
    key: 'nama',
    label: 'Fasilitas kesehatan',
    kelompok: 'Petugas & fasilitas',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },
  {
    type: 'faskes',
    key: 'jenis',
    label: 'Jenis fasilitas (Posyandu / Pustu)',
    kelompok: 'Petugas & fasilitas',
    perluServer: false,
    tipeField: TIPE_ENUM_OPSI,
  },
  {
    type: 'wilayah',
    key: 'kelurahan',
    label: 'Kelurahan (wilayah kerja)',
    kelompok: 'Petugas & fasilitas',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },
  {
    type: 'wilayah',
    key: 'kecamatan',
    label: 'Kecamatan (wilayah kerja)',
    kelompok: 'Petugas & fasilitas',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },

  {
    type: SUMBER_CARI_WARGA,
    key: 'nama_art',
    label: 'Cari nama di Data Sasaran',
    kelompok: 'Data warga',
    perluServer: true,
    tipeField: ['text'],
    kolom: 'nama_art',
  },
  {
    type: SUMBER_CARI_WARGA,
    key: 'nama_kk',
    label: 'Cari nama KK di Data Sasaran',
    kelompok: 'Data warga',
    perluServer: true,
    tipeField: ['text'],
    kolom: 'nama_kk',
  },
  {
    type: SUMBER_CARI_WARGA,
    key: 'nik',
    label: 'Cari NIK di Data Sasaran',
    kelompok: 'Data warga',
    perluServer: true,
    tipeField: ['text'],
    kolom: 'nik',
  },

  {
    type: 'warga',
    key: 'kelurahan',
    label: 'Kelurahan yang ada di data warga',
    kelompok: 'Data warga',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },
  {
    type: 'warga',
    key: 'kecamatan',
    label: 'Kecamatan yang ada di data warga',
    kelompok: 'Data warga',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },
  {
    type: 'warga',
    key: 'nama_art',
    label: `Nama warga (maks ${BATAS_NILAI_DISTINCT} nilai)`,
    kelompok: 'Data warga',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },
  {
    type: 'warga',
    key: 'alamat',
    label: `Alamat warga (maks ${BATAS_NILAI_DISTINCT} nilai)`,
    kelompok: 'Data warga',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },
  {
    type: 'warga',
    key: 'jenis_jamban_saniter',
    label: 'Jenis jamban saniter (data riwayat)',
    kelompok: 'Data warga',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },
  {
    type: 'warga',
    key: 'jenis_sumber_air_terlindung',
    label: 'Jenis sumber air terlindung (data riwayat)',
    kelompok: 'Data warga',
    perluServer: true,
    tipeField: TIPE_DINAMIS_OPSI,
  },

  {
    type: 'suggest',
    key: 'text',
    label: 'Daftar saran dari admin (petugas bebas isi)',
    kelompok: 'Saran',
    perluServer: false,
    tipeField: ['text'],
  },
]

const KELOMPOK_URUT: readonly KelompokSumber[] = [
  'Kategori warga',
  'Petugas & fasilitas',
  'Data warga',
  'Saran',
]

export function sumberOpsiPerKelompok(): Array<{
  kelompok: KelompokSumber
  daftar: SumberOpsi[]
}> {
  return KELOMPOK_URUT.map((kelompok) => ({
    kelompok,
    daftar: SUMBER_OPSI.filter((s) => s.kelompok === kelompok),
  })).filter((g) => g.daftar.length > 0)
}

export function cariSumber(
  type: string | null | undefined,
  key: string | null | undefined,
): SumberOpsi | null {
  if (!type) return null
  if (type === SUMBER_SUGGEST) return typeSumber(SUMBER_SUGGEST)

  // Data lama seperti optionSourceType: 'users' bisa tanpa key.
  if (!key) return typeSumber(type)

  return SUMBER_OPSI.find((s) => s.type === type && s.key === key) ?? null
}

export function typeSumber(type: string): SumberOpsi | null {
  return SUMBER_OPSI.find((s) => s.type === type) ?? null
}

export function nilaiEnum(key: string): readonly string[] | null {
  switch (key) {
    case 'agama':
      return AGAMA_VALUES
    case 'jenis_kelamin':
      return JENIS_KELAMIN_VALUES
    case 'pendidikan':
      return PENDIDIKAN_VALUES
    case 'pekerjaan':
      return PEKERJAAN_VALUES
    case 'status_kawin':
      return STATUS_KAWIN_VALUES
    case 'hubungan_keluarga':
      return HUBUNGAN_KELUARGA_VALUES
    case 'jenis':
      return FAS_KES_VALUES
    default:
      return null
  }
}

// Label tampilan ramah baca tanpa mengubah nilai enum Postgres yang tersimpan di database.
const LABEL_ENUM_KHUSUS: Record<string, string> = {
  'belum kawin': 'Belum Kawin',
  kawin: 'Kawin',
  'cerai mati': 'Cerai Mati',
  'cerai hidup': 'Cerai Hidup',
  'laki-laki': 'Laki-Laki',
  perempuan: 'Perempuan',
  'Famili lain': 'Famili Lain',
  SWASTA: 'Swasta',
  'Akademi/Diploma III/ Sarjana Muda': 'Akademi/Diploma III/Sarjana Muda',
  'Strata-II': 'Strata II',
}

export function labelEnum(value: string): string {
  return LABEL_ENUM_KHUSUS[value] ?? value
}

export function opsiEnum(
  key: string,
): Array<{ value: string; label: string }> | null {
  const nilai = nilaiEnum(key)
  if (!nilai) return null
  return nilai.map((v) => ({ value: v, label: labelEnum(v) }))
}

export const SUMBER_SUGGEST = 'suggest'

export function tipeBolehPakaiSumber(params: {
  tipe: TipeField
  type: string | null | undefined
  key: string | null | undefined
}): boolean {
  const { tipe, type, key } = params
  if (!type) return true

  const source = cariSumber(type, key)
  if (!source) return false

  if (source.tipeField) return source.tipeField.includes(tipe)
  return TIPE_BUTUH_OPSI.includes(tipe)
}
