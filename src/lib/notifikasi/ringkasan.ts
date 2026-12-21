import { selectTopWarnings, sortWarnings } from '@/lib/dashboard/warning'
import type { Warning, WarningSeverity } from '@/lib/dashboard/warning'
import type { FilterNotifikasi } from './types'

export const FILTER_SEMUA = 'all'

export const BATAS_LONCENG = 5

// Warning dengan region null bersifat global sehingga tetap lolos filter wilayah.
export function filterWarnings(
  list: Warning[],
  filter: FilterNotifikasi,
): Warning[] {
  const severity = filter.severity
  const type = filter.type
  const region = filter.region

  return selectTopWarnings(list, Number.MAX_SAFE_INTEGER).all.filter(
    (w) =>
      (severity === FILTER_SEMUA || w.severity === severity) &&
      (type === FILTER_SEMUA || w.type === type) &&
      (region === FILTER_SEMUA || w.region === region || w.region === null),
  )
}

export function hitungPerSeverity(
  list: Warning[],
): Record<WarningSeverity, number> {
  const out: Record<WarningSeverity, number> = {
    critical: 0,
    attention: 0,
    reminder: 0,
    info: 0,
  }
  for (const w of selectTopWarnings(list, Number.MAX_SAFE_INTEGER).all)
    out[w.severity] += 1
  return out
}

export function ringkasanNotifikasi(list: Warning[]): {
  total: number
  kritis: number
  teratas: Warning | null
} {
  const semua = selectTopWarnings(list, Number.MAX_SAFE_INTEGER).all
  return {
    total: semua.length,
    kritis: hitungPerSeverity(list).critical,
    teratas: semua[0] ?? null,
  }
}

export function untukLonceng(
  list: Warning[],
  limit = BATAS_LONCENG,
): {
  rows: Warning[]
  hidden: number
} {
  const semua = sortWarnings(list.filter((w) => w.status === 'active'))
  return {
    rows: semua.slice(0, limit),
    hidden: Math.max(0, semua.length - limit),
  }
}

export function urutSemua(list: Warning[]): Warning[] {
  return selectTopWarnings(list, Number.MAX_SAFE_INTEGER).all
}

export function labelSingkat(w: Warning): string {
  return w.description ? `${w.title} - ${w.description}` : w.title
}
