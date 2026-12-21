import type {
  CoverageRegion,
  JadwalItem,
  TindakLanjutItem,
} from '@/lib/dashboard/warning'

export interface NotifikasiData {
  regions: CoverageRegion[]
  jadwal: JadwalItem[]
  tindakLanjut: TindakLanjutItem[]
  ringkasan: {
    warga: number
    kunjungan: number
  }
}

export interface FilterNotifikasi {
  severity: string
  type: string
  region: string
}
