import type { TooltipPayloadEntry } from 'recharts'
import { formatAngka } from '@/lib/utils'
import type { MonthlyKunjunganRumahStat } from '@/lib/kunjungan-rumah/dashboard'

interface KegiatanTooltipProps {
  active?: boolean
  payload?: ReadonlyArray<TooltipPayloadEntry>
  label?: string | number
  onOpenDetails?: (month: string) => void
}

export function KunjunganRumahTrendTooltip({
  active,
  payload,
  label,
}: KegiatanTooltipProps) {
  if (!active || !payload || !label) return null

  const entry = payload[0]?.payload as MonthlyKunjunganRumahStat | undefined
  if (!entry) return null

  const { totalKunjungan = 0, byPosyandu = [] } = entry

  return (
    <div className="min-w-52 rounded-xl border border-line bg-surface p-3.5 shadow-[0_8px_20px_rgba(16,23,20,0.1)]">
      <div className="border-b border-line-2 pb-2 text-sm font-semibold text-ink-strong">
        {label}
      </div>

      <div className="mt-2 flex items-center justify-between gap-4 text-sm">
        <span className="text-muted">Total kunjungan</span>
        <span className="num font-semibold text-ink-strong">
          {formatAngka(totalKunjungan)}
        </span>
      </div>

      {byPosyandu.length > 0 ? (
        <div className="mt-2 space-y-1 border-t border-line-2 pt-2">
          {byPosyandu.map(({ nama, count }) => (
            <div
              key={nama}
              className="flex items-center justify-between gap-4 text-[13px]"
            >
              <span className="text-muted">{nama}</span>
              <span className="num font-medium text-ink">
                {formatAngka(count)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
