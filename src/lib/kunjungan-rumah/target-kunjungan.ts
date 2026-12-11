/**
 * Target dan metrik kunjungan rumah per kader (N rumah per kecamatan per tahun).
 *
 * Murni tanpa dependensi DB atau React agar bisa dipakai seragam di dashboard,
 * builder peringatan, dan halaman notifikasi, sekaligus mudah diuji.
 */

export type TargetKaderSeverity = 'critical' | 'attention' | 'reminder'

/**
 * Nilai sementara (placeholder acak) target kunjungan rumah per kecamatan per
 * tahun. Akan diganti dengan pengaturan / tabel target resmi pada PR terpisah.
 */
export const TARGET_KUNJUNGAN_KECAMATAN: Readonly<Record<string, number>> = {
  panggungrejo: 120,
  'bugul kidul': 85,
  gadingrejo: 105,
  purworejo: 140,
}

/** Target bawaan jika kecamatan kader belum terdaftar pada peta placeholder. */
export const DEFAULT_TARGET_KUNJUNGAN_TAHUNAN = 100

export interface TargetKaderAlertConfig {
  /** Persentase minimal sisa target untuk dianggap masih banyak rumah tersisa. */
  minPersenTersisa: number
  /** Persentase sisa target yang menaikkan severity ke critical saat <= 30 hari. */
  criticalPersenTersisa: number
  /** Ambang hari menjelang batas waktu (diurutkan otomatis dari terkecil). */
  milestones: ReadonlyArray<{ days: number; severity: TargetKaderSeverity }>
}

export const DEFAULT_TARGET_KADER_ALERT_CONFIG: TargetKaderAlertConfig = {
  minPersenTersisa: 25,
  criticalPersenTersisa: 50,
  milestones: [
    { days: 14, severity: 'critical' },
    { days: 30, severity: 'attention' },
    { days: 60, severity: 'reminder' },
  ],
}

export interface MetrikKunjunganKader {
  userId: string
  nama: string
  kecamatan: string
  kelurahan: string
  fasKes: string
  tahun: number
  /** Tanggal batas akhir tahunan (YYYY-MM-DD), inklusif. */
  deadline: string
  sisaHari: number
  /** Target jumlah rumah per kecamatan per tahun. */
  target: number
  /** Jumlah kunjungan rumah yang sudah dilakukan kader pada tahun ini. */
  selesai: number
  /** Sisa kunjungan rumah terhadap target tahunan. */
  tersisa: number
  persenSelesai: number
  persenTersisa: number
}

export type EvaluasiTargetKader =
  | { perluNotifikasi: false }
  | {
      perluNotifikasi: true
      severity: TargetKaderSeverity
      title: string
      description: string
    }

const fmtInt = (n: number) => n.toLocaleString('id-ID')

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function diffDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86_400_000)
}

/** Ambil target kunjungan rumah tahunan untuk satu kecamatan. */
export function targetKunjunganKecamatan(kecamatan: string): number {
  const key = kecamatan.trim().toLowerCase()
  return TARGET_KUNJUNGAN_KECAMATAN[key] ?? DEFAULT_TARGET_KUNJUNGAN_TAHUNAN
}

export function hitungMetrikKunjunganKader(input: {
  userId: string
  nama: string
  kecamatan: string
  kelurahan: string
  fasKes: string
  selesai: number
  target?: number
  now?: Date
}): MetrikKunjunganKader {
  const now = input.now ?? new Date()
  const tahun = now.getFullYear()
  const deadline = `${tahun}-12-31`
  // Akhir tahun inklusif: 31 Des masih menyisakan 1 hari kerja.
  const endExclusive = new Date(tahun + 1, 0, 1)
  const sisaHari = Math.max(0, diffDays(endExclusive, startOfDay(now)))

  const target = Math.max(
    0,
    Math.floor(input.target ?? targetKunjunganKecamatan(input.kecamatan)),
  )
  const selesai = Math.max(0, Math.floor(input.selesai))
  const tersisa = Math.max(0, target - selesai)
  const persenSelesai =
    target > 0 ? Math.min(100, Math.round((selesai / target) * 100)) : 100
  const persenTersisa = target > 0 ? Math.round((tersisa / target) * 100) : 0

  return {
    userId: input.userId,
    nama: input.nama,
    kecamatan: input.kecamatan,
    kelurahan: input.kelurahan,
    fasKes: input.fasKes,
    tahun,
    deadline,
    sisaHari,
    target,
    selesai,
    tersisa,
    persenSelesai,
    persenTersisa,
  }
}

/**
 * Tentukan apakah kader perlu diberi notifikasi karena mendekati batas waktu
 * tahunan dan masih memiliki banyak rumah yang belum dikunjungi.
 */
export function evaluasiPeringatanTargetKader(
  metrik: MetrikKunjunganKader,
  cfg: TargetKaderAlertConfig = DEFAULT_TARGET_KADER_ALERT_CONFIG,
): EvaluasiTargetKader {
  if (metrik.target <= 0 || metrik.tersisa <= 0) {
    return { perluNotifikasi: false }
  }
  if (metrik.persenTersisa < cfg.minPersenTersisa) {
    return { perluNotifikasi: false }
  }

  const milestone = [...cfg.milestones]
    .sort((a, b) => a.days - b.days)
    .find((m) => metrik.sisaHari <= m.days)

  if (!milestone) {
    return { perluNotifikasi: false }
  }

  // Jika sisa waktu <= 30 hari dan separuh atau lebih target belum tersentuh,
  // naikkan ke critical agar kader segera menindaklanjuti.
  const severity: TargetKaderSeverity =
    metrik.sisaHari <= 30 && metrik.persenTersisa >= cfg.criticalPersenTersisa
      ? 'critical'
      : milestone.severity

  const title =
    metrik.sisaHari === 0
      ? `Target kunjungan rumah belum tercapai (${fmtInt(metrik.tersisa)} rumah tersisa)`
      : `Batas target kunjungan rumah ${metrik.sisaHari} hari lagi (${fmtInt(metrik.tersisa)} rumah tersisa)`

  const description = `Baru ${fmtInt(metrik.selesai)} dari ${fmtInt(metrik.target)} rumah selesai (${metrik.persenSelesai}%) di Kec. ${metrik.kecamatan} untuk tahun ${metrik.tahun}.`

  return {
    perluNotifikasi: true,
    severity,
    title,
    description,
  }
}
