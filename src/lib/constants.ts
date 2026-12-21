export const KELS = ['Trajeng', 'Ngemplakrejo', 'Tambaan', 'Mayangan'] as const
export const PRIOS = [
  'ODGJ',
  'Bumil Risti',
  'Balita Risti',
  'TB',
  'Stunting',
] as const
export const POSY = ['Melati 1', 'Mawar 2', 'Kenanga', 'Flamboyan'] as const
export const JENIS_KEGIATAN = [
  'Penyuluhan',
  'Posyandu',
  'Kelas ibu',
  'Senam',
  'Gotong royong',
  'Pelatihan kader',
] as const
export const HASIL_KUNJUNGAN_RUMAH = [
  'Selesai — sehat / terkendali',
  'Kontrol ulang',
  'Rujuk ke Puskesmas',
] as const

// Jangan diubah: seeder dan runtime mencocokkan form bawaan lewat kode ini (`forms.nama` boleh diubah admin).
export const KODE_FORM_BAWAAN = {
  kegiatan: 'KEGIATAN_PEMBERDAYAAN',
  kunjunganRumah: 'CHECKLIST_KUNJUNGAN_RUMAH',
} as const

export const APP_BRAND = {
  name: 'PUSKESMAS TRAJENG',
  region: 'KOTA PASURUAN',
} as const

export const STORAGE_KEYS = {
  rekap: 'pws-rekap',
  tour: 'pws-tour',
} as const

export const SESSION_IDLE_MS = 60 * 60 * 1000 // sliding; diperpanjang saat sisa waktu mendekati habis
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000 // plafon absolut untuk exp JWT dan umur cookie

export const SESSION_PROFILE = {
  username: 'admin',
  name: 'A. Jubaidi',
  role: 'Admin',
} as const

export const PAGE_SIZE = 10

export const MAX_FOTO = 6
export const MAX_FILE_BYTES = 2 * 1024 * 1024
export const BLOCKED_MIME = new Set(['image/svg+xml', 'image/svg'])

export const PREFIX_FOTO_FORM = 'form'
export const PATH_FOTO =
  /^(?:kunjungan-rumah|form)\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/
export const PATH_FOTO_FORM = /^form\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/
