import { normalisasiWilayah } from '@/lib/utils'
import {
  querySurveyStatsByNik,
  queryWargaImportUntukCakupan,
} from './sasaran.server'

export interface KelurahanStat {
  name: string
  total: number
  dikunjungi: number
  pct: number
  sub: string
}

// Denominator diambil dari data import agar warga yang belum diperiksa tetap masuk target;
// data warga_sudah_diperiksa (wargaTambahan) diprioritaskan per NIK agar koreksi kelurahan saat kunjungan
// dan duplikasi NIK di tabel import tidak membuat angka kartu cakupan berbeda dari Kelurahan View.
export function kelurahanStatDari(
  warga: Array<{ nik: string | null; kelurahan: string | null }>,
  stats: Array<{ nik: string }>,
  wargaTambahan: Array<{ nik: string; kelurahan: string }> = [],
): KelurahanStat[] {
  const visited = new Set(stats.map((s) => s.nik.trim()).filter(Boolean))
  const nikTerhitung = new Set<string>()
  const byKel = new Map<
    string,
    { name: string; total: number; dikunjungi: number }
  >()

  const tambah = (kelurahan: string, nik: string | null) => {
    const name = kelurahan.trim()
    if (!name) return
    if (nik) {
      if (nikTerhitung.has(nik)) return
      nikTerhitung.add(nik)
    }
    const key = normalisasiWilayah(name)
    const cur = byKel.get(key) ?? { total: 0, dikunjungi: 0, name }
    cur.total += 1
    if (nik && visited.has(nik)) cur.dikunjungi += 1
    byKel.set(key, cur)
  }

  // Proses warga_sudah_diperiksa lebih dulu agar kelurahan yang sudah dikoreksi kader menang atas tabel import.
  for (const w of wargaTambahan) {
    const nik = w.nik.trim()
    if (!nik) continue
    tambah(w.kelurahan, nik)
  }
  for (const w of warga) {
    const nik = w.nik?.trim() || null
    tambah(w.kelurahan ?? '', nik)
  }

  return [...byKel.values()].map((v) => ({
    name: v.name,
    total: v.total,
    dikunjungi: v.dikunjungi,
    pct: v.total ? Math.round((v.dikunjungi / v.total) * 100) : 0,
    sub: `${v.dikunjungi} / ${v.total} jiwa dikunjungi`,
  }))
}

export async function queryKelurahanStats(
  kelurahan?: string,
): Promise<KelurahanStat[]> {
  const [wargaImport, stats] = await Promise.all([
    queryWargaImportUntukCakupan(kelurahan),
    querySurveyStatsByNik(undefined, true, undefined, kelurahan),
  ])
  return kelurahanStatDari(wargaImport, stats)
}
