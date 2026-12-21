import {
  CalendarClock,
  ClipboardList,
  Hourglass,
  MapPin,
  UserX,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { PillVariant } from '@/lib/utils'
import type { WarningSeverity, WarningType } from '@/lib/dashboard/warning'
import type { MantineColor } from '@mantine/core'

export const SEVERITY_META: Record<
  WarningSeverity,
  { label: string; variant: PillVariant; color: MantineColor }
> = {
  critical: { label: 'Kritis', variant: 'belum', color: 'red' },
  attention: { label: 'Perlu perhatian', variant: 'tindak', color: 'orange' },
  reminder: { label: 'Pengingat', variant: 'process', color: 'yellow' },
  info: { label: 'Info', variant: 'pending', color: 'blue' },
}

export const SEVERITY_URUTAN: WarningSeverity[] = [
  'critical',
  'attention',
  'reminder',
  'info',
]

export const WARNING_TYPE_LABEL: Record<WarningType, string> = {
  sasaran_belum_dikunjungi: 'Cakupan kunjungan',
  jadwal_terlambat: 'Jadwal kunjungan',
  periode_mendekati_akhir: 'Periode monitoring',
  cakupan_wilayah_rendah: 'Cakupan wilayah',
  tindak_lanjut_belum_selesai: 'Tindak lanjut',
}

export const WARNING_TYPE_ICON: Record<WarningType, LucideIcon> = {
  sasaran_belum_dikunjungi: UserX,
  jadwal_terlambat: CalendarClock,
  periode_mendekati_akhir: Hourglass,
  cakupan_wilayah_rendah: MapPin,
  tindak_lanjut_belum_selesai: ClipboardList,
}
