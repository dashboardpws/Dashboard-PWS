export function cn(...inputs: (string | false | null | undefined)[]) {
  return inputs.filter(Boolean).join(' ')
}

export type TagVariant = 'odgj' | 'bumil' | 'balita' | 'tb' | 'stunt'

export type StatusVariant =
  | 'done'
  | 'process'
  | 'pending'
  | 'belum'
  | 'jadwal'
  | 'tindak'
  | 'on'
  | 'off'
  | 'hadir'
  | 'izin'

export type BadgeVariant = 'ok' | 'hadir' | 'izin'

export type PillVariant = TagVariant | StatusVariant | BadgeVariant

export const STATUS_TEXT_CLASS: Record<PillVariant, string> = {
  odgj: 'text-[var(--color-chip-prio-odgj-text)]',
  bumil: 'text-[var(--color-chip-prio-bumil-text)]',
  balita: 'text-[var(--color-chip-prio-balita-text)]',
  tb: 'text-[var(--color-chip-prio-tb-text)]',
  stunt: 'text-[var(--color-chip-prio-stunt-text)]',
  done: 'text-[var(--color-status-done-text)]',
  process: 'text-[var(--color-status-process-text)]',
  pending: 'text-[var(--color-status-pending-text)]',
  belum: 'text-[var(--color-status-belum-text)]',
  jadwal: 'text-[var(--color-status-jadwal-text)]',
  tindak: 'text-[var(--color-status-tindak-text)]',
  on: 'text-[var(--color-status-on-text)]',
  off: 'text-[var(--color-status-off-text)]',
  hadir: 'text-[var(--color-status-hadir-text)]',
  izin: 'text-[var(--color-status-izin-text)]',
  ok: 'text-[var(--color-badge-ok-text)]',
}

export const STATUS_DOT_CLASS: Record<PillVariant, string> = {
  odgj: 'bg-[var(--color-chip-prio-odgj-text)]',
  bumil: 'bg-[var(--color-chip-prio-bumil-text)]',
  balita: 'bg-[var(--color-chip-prio-balita-text)]',
  tb: 'bg-[var(--color-chip-prio-tb-text)]',
  stunt: 'bg-[var(--color-chip-prio-stunt-text)]',
  done: 'bg-accent',
  process: 'bg-warn',
  pending: 'bg-muted',
  belum: 'bg-danger',
  jadwal: 'bg-warn',
  tindak: 'bg-danger',
  on: 'bg-accent',
  off: 'bg-muted',
  hadir: 'bg-accent',
  izin: 'bg-warn',
  ok: 'bg-accent',
}

export const PILL_STYLES: Record<PillVariant, string> = {
  odgj: 'border-[var(--color-chip-prio-odgj-border)] bg-[var(--color-chip-prio-odgj-bg)] text-[var(--color-chip-prio-odgj-text)]',
  bumil:
    'border-[var(--color-chip-prio-bumil-border)] bg-[var(--color-chip-prio-bumil-bg)] text-[var(--color-chip-prio-bumil-text)]',
  balita:
    'border-[var(--color-chip-prio-balita-border)] bg-[var(--color-chip-prio-balita-bg)] text-[var(--color-chip-prio-balita-text)]',
  tb: 'border-[var(--color-chip-prio-tb-border)] bg-[var(--color-chip-prio-tb-bg)] text-[var(--color-chip-prio-tb-text)]',
  stunt:
    'border-[var(--color-chip-prio-stunt-border)] bg-[var(--color-chip-prio-stunt-bg)] text-[var(--color-chip-prio-stunt-text)]',
  done: 'border-[var(--color-status-done-border)] bg-[var(--color-status-done-bg)] text-[var(--color-status-done-text)]',
  process:
    'border-[var(--color-status-process-border)] bg-[var(--color-status-process-bg)] text-[var(--color-status-process-text)]',
  pending:
    'border-[var(--color-status-pending-border)] bg-[var(--color-status-pending-bg)] text-[var(--color-status-pending-text)]',
  belum:
    'border-[var(--color-status-belum-border)] bg-[var(--color-status-belum-bg)] text-[var(--color-status-belum-text)]',
  jadwal:
    'border-[var(--color-status-jadwal-border)] bg-[var(--color-status-jadwal-bg)] text-[var(--color-status-jadwal-text)]',
  tindak:
    'border-[var(--color-status-tindak-border)] bg-[var(--color-status-tindak-bg)] text-[var(--color-status-tindak-text)]',
  on: 'border-[var(--color-status-on-border)] bg-[var(--color-status-on-bg)] text-[var(--color-status-on-text)]',
  off: 'border-[var(--color-status-off-border)] bg-[var(--color-status-off-bg)] text-[var(--color-status-off-text)]',
  hadir:
    'border-[var(--color-status-hadir-border)] bg-[var(--color-status-hadir-bg)] text-[var(--color-status-hadir-text)]',
  izin: 'border-[var(--color-status-izin-border)] bg-[var(--color-status-izin-bg)] text-[var(--color-status-izin-text)]',
  ok: 'border-[var(--color-badge-ok-border)] bg-[var(--color-badge-ok-bg)] text-[var(--color-badge-ok-text)]',
}

const PRIO_TO_TAG: Record<string, TagVariant> = {
  ODGJ: 'odgj',
  'Bumil Risti': 'bumil',
  'Balita Risti': 'balita',
  TB: 'tb',
  Stunting: 'stunt',
}

export function priorityTagVariant(prio?: string | null): TagVariant {
  return PRIO_TO_TAG[prio ?? ''] ?? 'odgj'
}

export type ButtonVariant =
  'default' | 'primary' | 'ghost' | 'danger' | 'export'
export type ButtonSize = 'md' | 'sm'

export const BUTTON_VARIANT_CLASS: Record<ButtonVariant, string> = {
  default:
    'border-control bg-surface text-ink hover:border-ink-2 hover:bg-surface-2',
  primary:
    'border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover',
  ghost:
    'border-control bg-surface text-ink hover:border-accent hover:bg-accent-light hover:text-accent',
  danger:
    'border-[var(--color-danger-border)] bg-surface text-danger hover:bg-[var(--color-danger-soft)]',
  export:
    'border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover',
}

export const BUTTON_SIZE_CLASS: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 py-2 text-sm',
  sm: 'min-h-9.5 px-3 py-1.5 text-sm',
}

export function buttonClass(
  variant: ButtonVariant = 'default',
  size: ButtonSize = 'md',
): string {
  return `${BUTTON_VARIANT_CLASS[variant]} ${BUTTON_SIZE_CLASS[size]}`
}

export function pctOf(bagian: number, total: number): number {
  return total > 0 ? Math.round((bagian / total) * 100) : 0
}

// Tampilkan 0,1% (bukan 0%) untuk proporsi non-nol yang sangat kecil agar cakupan awal tetap terbaca.
export function formatPersenRingkas(
  bagian: number,
  total: number,
  pct = pctOf(bagian, total),
): string {
  if (pct === 0 && bagian > 0 && total > 0) {
    return `${Math.max(0.1, (bagian / total) * 100)
      .toFixed(1)
      .replace('.', ',')}%`
  }
  return `${pct}%`
}

export const CARD_SHELL = 'rounded-[8px] border border-line bg-surface'

export function formatNamaWilayah(nama: string): string {
  const bersih = nama.trim()
  if (!bersih) return bersih
  if (bersih !== bersih.toUpperCase()) return bersih
  return bersih
    .toLowerCase()
    .replace(
      /(^|[\s-])(\p{L})/gu,
      (_, sep: string, ch: string) => sep + ch.toUpperCase(),
    )
}

// Abaikan apostrof agar "Tambaan" di dropdown cocok dengan "Tamba'an" dari basis data.
export function normalisasiWilayah(nilai: string): string {
  return nilai.trim().toLocaleLowerCase('id-ID').replace(/['’`]/g, '')
}

const POLA_TANGGAL_ISO = /^(\d{4})-(\d{2})-(\d{2})$/

// Validasi kalender penuh (bukan sekadar regex) agar tanggal mustahil seperti 2026-02-31 tidak melempar galat cast ::date di PostgreSQL.
export function tanggalIsoValid(nilai?: string): string | undefined {
  if (!nilai) return undefined
  const cocok = POLA_TANGGAL_ISO.exec(nilai.trim())
  if (!cocok) return undefined
  const tahun = Number(cocok[1])
  const bulan = Number(cocok[2])
  const hari = Number(cocok[3])
  const dt = new Date(Date.UTC(tahun, bulan - 1, hari))
  if (
    dt.getUTCFullYear() !== tahun ||
    dt.getUTCMonth() + 1 !== bulan ||
    dt.getUTCDate() !== hari
  ) {
    return undefined
  }
  return `${cocok[1]}-${cocok[2]}-${cocok[3]}`
}

const LABEL_SECTION_BAWAAN: Record<string, string> = {
  keluargainfo: 'Info Keluarga',
  anggota: 'Anggota',
  sanitasi: 'Sanitasi',
  masalah: 'Masalah',
  hasil: 'Hasil',
  'ibu-hamil': 'Ibu Hamil',
  'bersalin-nifas': 'Bersalin & Nifas',
  bayi: 'Bayi',
  balita: 'Balita',
  remaja: 'Remaja',
  dewasa: 'Dewasa',
  lansia: 'Lansia',
  tbc: 'TBC',
  identitas: 'Identitas',
  peserta: 'Peserta',
  dokumentasi: 'Dokumentasi',
}

const AKRONIM_SECTION = new Set(['tbc', 'nik', 'kk', 'pws', 'odgj', 'dm', 'tb'])

export function formatNamaSection(nama: string): string {
  const bersih = nama.trim()
  if (!bersih) return bersih
  const peta = LABEL_SECTION_BAWAAN[bersih.toLowerCase()]
  if (peta) return peta
  // Jika sudah berisi spasi dan huruf besar di awal kata, pertahankan pilihan admin.
  if (/\s/.test(bersih) && /^[A-Z]/.test(bersih)) return bersih
  return bersih
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((kata) => {
      const rendah = kata.toLowerCase()
      if (AKRONIM_SECTION.has(rendah)) return rendah.toUpperCase()
      return rendah.charAt(0).toUpperCase() + rendah.slice(1)
    })
    .join(' ')
}

export function formatAngka(n: number): string {
  return Number.isFinite(n) ? n.toLocaleString('id-ID') : '0'
}

export function statusVariantFrom(value?: string | null): StatusVariant {
  switch (value) {
    case 'Sudah':
    case 'Selesai':
    case 'Aktif':
      return 'done'
    case 'Belum':
      return 'belum'
    case 'Perlu tindak lanjut':
      return 'process'
    case 'Terjadwal':
      return 'jadwal'
    case 'Hadir':
      return 'hadir'
    case 'Izin':
      return 'izin'
    case 'Nonaktif':
      return 'off'
    default:
      return 'pending'
  }
}

export function hariIni(): string {
  const t = new Date()
  const y = t.getFullYear()
  const m = String(t.getMonth() + 1).padStart(2, '0')
  const d = String(t.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const todayISO = hariIni

export function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

export function triggerDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  // revoke async agar Firefox sempat mulai download
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function escapeCsvCell(v: string | number): string {
  let s = String(v)
  // Cegah formula injection Excel untuk awalan =, +, -, @, tab, atau CR.
  if (/^[=+\-@\t\r]/.test(s)) s = `\t${s}`
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function downloadCsv(
  filename: string,
  head: string[],
  rows: (string | number)[][],
) {
  const esc = escapeCsvCell
  const content =
    '\uFEFF' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\n')
  triggerDownload(
    filename,
    new Blob([content], { type: 'text/csv;charset=utf-8' }),
  )
}

export function normalkanNik(nik: string): string {
  return String(nik).replace(/\D/g, '').slice(0, 16)
}

export function isValidNik(nik: string): boolean {
  return /^\d{16}$/.test(nik)
}

export function pesanError(err: unknown, cadangan: string): string {
  if (typeof err === 'object' && err !== null) {
    const pesan = (err as { pesan?: unknown }).pesan
    if (typeof pesan === 'string' && pesan.trim() !== '') return pesan
  }
  if (err instanceof Error && err.message) return err.message
  return cadangan
}
