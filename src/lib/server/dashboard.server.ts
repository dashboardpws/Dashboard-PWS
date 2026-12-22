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

// Denominator diambil dari data import agar warga yang baru masuk warga_sudah_diperiksa setelah dikunjungi tidak hilang dari target.
export function kelurahanStatDari(
  warga: Array<{ nik: string | null; kelurahan: string | null }>,
  stats: Array<{ nik: string }>,
): KelurahanStat[] {
  const visited = new Set(stats.map((s) => s.nik))
  const byKel = new Map<
    string,
    { name: string; total: number; dikunjungi: number }
  >()
  for (const w of warga) {
    const name = w.kelurahan?.trim() ?? ''
    if (!name) continue
    const key = name.toLocaleLowerCase('id-ID')
    const cur = byKel.get(key) ?? { total: 0, dikunjungi: 0, name }
    cur.total += 1
    if (w.nik && visited.has(w.nik.trim())) cur.dikunjungi += 1
    byKel.set(key, cur)
  }
  return [...byKel.values()].map((v) => ({
    name: v.name,
    total: v.total,
    dikunjungi: v.dikunjungi,
    pct: v.total ? Math.round((v.dikunjungi / v.total) * 100) : 0,
    sub: `${v.dikunjungi} / ${v.total} jiwa dikunjungi`,
  }))
}

export async function queryKelurahanStats(): Promise<KelurahanStat[]> {
  const [wargaImport, stats] = await Promise.all([
    queryWargaImportUntukCakupan(),
    querySurveyStatsByNik(),
  ])
  return kelurahanStatDari(wargaImport, stats)
}
