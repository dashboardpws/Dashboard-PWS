import type { TipeField } from './validasi'
import { SUMBER_CARI_WARGA } from './sumber-opsi'
import type { KelompokTemplate, TemplateField } from './types-template-field'

export type { KelompokTemplate, TemplateField } from './types-template-field'

function warga(
  id: string,
  nama: string,
  label: string,
  tipe: TipeField,
  ikon: string,
  hint: string,
): TemplateField {
  return {
    id,
    nama,
    label,
    tipe,
    kelompok: 'Data warga',
    optionSourceType: null,
    optionSourceKey: null,
    hint,
    ikon,
  }
}

function enumWarga(
  id: string,
  nama: string,
  label: string,
  key: string,
  ikon: string,
): TemplateField {
  return {
    id,
    nama,
    label,
    tipe: 'radio',
    kelompok: 'Kategori warga',
    optionSourceType: 'enum',
    optionSourceKey: key,
    hint: `Pilihan diambil dari enum \`${key}\``,
    ikon,
  }
}

function sumberData(
  id: string,
  nama: string,
  label: string,
  type: string,
  key: string,
  ikon: string,
  hint: string,
): TemplateField {
  return {
    id,
    nama,
    label,
    tipe: 'select',
    kelompok: 'Petugas & fasilitas',
    optionSourceType: type,
    optionSourceKey: key,
    hint,
    ikon,
  }
}

function cariWarga(
  id: string,
  nama: string,
  label: string,
  key: 'nama_art' | 'nama_kk' | 'nik',
  ikon: string,
  hint: string,
): TemplateField {
  return {
    id,
    nama,
    label,
    tipe: 'text',
    kelompok: 'Data warga',
    optionSourceType: SUMBER_CARI_WARGA,
    optionSourceKey: key,
    hint,
    ikon,
  }
}

export const TEMPLATE_FIELD: readonly TemplateField[] = [
  cariWarga(
    'warga-nama',
    'nama',
    'Nama warga',
    'nama_art',
    'User',
    'Bisa diisi dari Data Sasaran',
  ),
  cariWarga(
    'warga-nama-kk',
    'nama_kk',
    'Nama kepala keluarga',
    'nama_kk',
    'Users',
    'Bisa diisi dari Data Sasaran',
  ),
  cariWarga(
    'warga-nik',
    'nik',
    'NIK',
    'nik',
    'CreditCard',
    'Bisa diisi dari Data Sasaran',
  ),
  warga(
    'warga-tgl-lahir',
    'tgl_lahir',
    'Tanggal lahir',
    'date',
    'Calendar',
    'Format YYYY-MM-DD',
  ),
  warga(
    'warga-alamat',
    'alamat',
    'Alamat',
    'text',
    'MapPin',
    'Alamat lengkap sesuai domisili',
  ),
  warga(
    'warga-rt',
    'rt',
    'RT',
    'text',
    'Hash',
    'Nomor RT, boleh dengan nol di depan',
  ),
  warga(
    'warga-rw',
    'rw',
    'RW',
    'text',
    'Hash',
    'Nomor RW, boleh dengan nol di depan',
  ),

  enumWarga('enum-agama', 'agama', 'Agama', 'agama', 'Sparkles'),
  enumWarga(
    'enum-jk',
    'jenis_kelamin',
    'Jenis kelamin',
    'jenis_kelamin',
    'Circle',
  ),
  enumWarga(
    'enum-pendidikan',
    'pendidikan',
    'Pendidikan',
    'pendidikan',
    'GraduationCap',
  ),
  enumWarga(
    'enum-pekerjaan',
    'pekerjaan',
    'Pekerjaan',
    'pekerjaan',
    'Briefcase',
  ),
  enumWarga(
    'enum-status-kawin',
    'status_kawin',
    'Status kawin',
    'status_kawin',
    'Heart',
  ),
  enumWarga(
    'enum-hubungan',
    'hubungan_keluarga',
    'Hubungan dalam keluarga',
    'hubungan_keluarga',
    'Users',
  ),

  sumberData(
    'sumber-petugas',
    'petugas',
    'Petugas pencatat',
    'users',
    'petugas',
    'UserCheck',
    'Akun petugas yang aktif',
  ),
  sumberData(
    'sumber-faskes',
    'faskes',
    'Fasilitas kesehatan',
    'faskes',
    'nama',
    'Hospital',
    'Semua fasilitas yang terdaftar',
  ),
]

const KELOMPOK_URUT: readonly KelompokTemplate[] = [
  'Data warga',
  'Kategori warga',
  'Petugas & fasilitas',
]

export function templatePerKelompok(): Array<{
  kelompok: KelompokTemplate
  daftar: TemplateField[]
}> {
  return KELOMPOK_URUT.map((kelompok) => ({
    kelompok,
    daftar: TEMPLATE_FIELD.filter((t) => t.kelompok === kelompok),
  })).filter((g) => g.daftar.length > 0)
}

export const PREFIX_ID_TEMPLATE = 'template-'

export function idDragTemplate(templateId: string): string {
  return `${PREFIX_ID_TEMPLATE}${templateId}`
}

export function cariTemplate(idDrag: string): TemplateField | null {
  if (!idDrag.startsWith(PREFIX_ID_TEMPLATE)) return null
  const id = idDrag.slice(PREFIX_ID_TEMPLATE.length)
  return TEMPLATE_FIELD.find((t) => t.id === id) ?? null
}

export type PresetField = ReturnType<typeof presetDariTemplate>

export function presetDariTemplate(template: TemplateField): {
  nama: string
  label: string
  tipe: TipeField
  optionSourceType: string | null
  optionSourceKey: string | null
  opsi: never[]
} {
  return {
    nama: template.nama,
    label: template.label,
    tipe: template.tipe,
    optionSourceType: template.optionSourceType,
    optionSourceKey: template.optionSourceKey,
    opsi: [],
  }
}
