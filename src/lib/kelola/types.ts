export const TABS = [
  { key: 'form-builder', label: 'Formulir' },
  { key: 'priority', label: 'Prioritas' },
  { key: 'facility', label: 'Fasilitas' },
  { key: 'staff', label: 'Kader' },
] as const

export type KelolaTab = (typeof TABS)[number]['key']
