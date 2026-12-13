import { ProgressBar } from '@/components/ui'
import { cn, formatAngka, formatNamaWilayah } from '@/lib/utils'

export interface KelStat {
  kel: string
  n: number
  pct: number
}

export interface KelStatsGridProps {
  stats: KelStat[]
  unit: string
}

export function KelStatsGrid({ stats, unit }: KelStatsGridProps) {
  return (
    <div className="mt-4 grid grid-cols-4 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-md:grid-cols-2 max-md:divide-x-0">
      {stats.map((s, idx) => (
        <div
          key={s.kel}
          className={cn(
            'p-4',
            idx % 2 === 0 && 'max-md:border-r max-md:border-line',
            idx < stats.length - 2 && 'max-md:border-b max-md:border-line',
          )}
        >
          <div className="text-sm font-semibold text-ink-strong">
            Kel. {formatNamaWilayah(s.kel)}
          </div>
          <div className="num mt-0.5 text-xs text-muted">
            {formatAngka(s.n)} {unit}
          </div>
          <ProgressBar value={s.pct} className="mt-2.5" />
        </div>
      ))}
    </div>
  )
}
