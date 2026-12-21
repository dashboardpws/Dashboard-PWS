export const TIPE_KOLOM_GROUP = [
  'text',
  'textarea',
  'number',
  'select',
  'radio',
  'checkbox',
  'date',
  'time',
] as const

export type TipeKolomGroup = (typeof TIPE_KOLOM_GROUP)[number]

export interface GroupColumnDefinition {
  key: string
  label: string
  type: TipeKolomGroup
  options: string[]
}

export function kolomGroupDefault(jumlah: number): GroupColumnDefinition[] {
  return Array.from({ length: Math.max(1, jumlah) }, (_, index) => ({
    key: `kolom${index + 1}`,
    label: `Kolom ${index + 1}`,
    type: 'text',
    options: [],
  }))
}
