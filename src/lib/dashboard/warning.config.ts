import type { HASIL_KUNJUNGAN_RUMAH } from '@/lib/constants'
import type { WarningSeverity } from './warning'

export const HASIL_PERLU_TINDAK_LANJUT: readonly (typeof HASIL_KUNJUNGAN_RUMAH)[number][] =
  ['Kontrol ulang', 'Rujuk ke Puskesmas']

export interface WarningConfig {
  period: { startDate: string; endDate: string }
  sasaranBelum: { severity: WarningSeverity }
  jadwalTerlambat: { severity: WarningSeverity }
  /** Urutan tidak penting; dipilih milestone terkecil yang sudah terlewati. */
  endOfPeriodMilestones: { days: number; severity: WarningSeverity }[]
  coverage: {
    lowPct: number
    criticalPct: number
    /** Abaikan wilayah dengan sasaran di bawah ini agar rasio kecil (mis. 1/2) bukan sinyal palsu. */
    minSasaran: number
  }
  tindakLanjut: {
    openHasil: readonly string[]
    ageBands: { overDays: number; severity: WarningSeverity }[]
    defaultSeverity: WarningSeverity
  }
  display: { maxItems: number }
}

export const WARNING_CONFIG: WarningConfig = {
  period: { startDate: '2026-01-01', endDate: '2026-12-31' },
  sasaranBelum: { severity: 'critical' },
  jadwalTerlambat: { severity: 'attention' },
  endOfPeriodMilestones: [
    { days: 90, severity: 'info' },
    { days: 30, severity: 'reminder' },
    { days: 14, severity: 'attention' },
    { days: 7, severity: 'critical' },
  ],
  coverage: { lowPct: 70, criticalPct: 40, minSasaran: 10 },
  tindakLanjut: {
    openHasil: HASIL_PERLU_TINDAK_LANJUT,
    ageBands: [
      { overDays: 30, severity: 'critical' },
      { overDays: 14, severity: 'attention' },
      { overDays: 7, severity: 'reminder' },
    ],
    defaultSeverity: 'info',
  },
  display: { maxItems: 5 },
}
