import type { NotifikasiData } from '@/lib/notifikasi/types'
import {
  deriveJadwal,
  deriveTindakLanjutDari,
  keVisitRecord,
} from '@/lib/notifikasi/sumber-warning'
import { queryKelurahanStats } from '@/lib/server/dashboard.server'
import { listKunjunganRumahRecords } from '@/lib/server/kunjungan-rumah.server'

export async function ambilNotifikasiData(
  kelurahan?: string,
): Promise<NotifikasiData> {
  const [statsKelurahan, records] = await Promise.all([
    queryKelurahanStats(kelurahan),
    listKunjunganRumahRecords(kelurahan),
  ])
  const visits = keVisitRecord(records)
  return {
    regions: statsKelurahan.map((k) => ({
      name: k.name,
      total: k.total,
      dikunjungi: k.dikunjungi,
    })),
    jadwal: deriveJadwal(visits),
    tindakLanjut: deriveTindakLanjutDari(visits),
    ringkasan: {
      warga: statsKelurahan.reduce((a, k) => a + k.total, 0),
      kunjungan: records.length,
    },
  }
}
