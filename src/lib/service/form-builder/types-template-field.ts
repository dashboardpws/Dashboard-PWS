import type { TipeField } from './validasi'

export type KelompokTemplate =
  'Data warga' | 'Kategori warga' | 'Petugas & fasilitas'

export interface TemplateField {
  id: string
  nama: string
  label: string
  tipe: TipeField
  kelompok: KelompokTemplate
  optionSourceType: string | null
  optionSourceKey: string | null
  hint: string
  ikon: string
}
