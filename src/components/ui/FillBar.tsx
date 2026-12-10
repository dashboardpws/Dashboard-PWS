import { ProgressBar } from './ProgressBar'
import { cn } from '@/lib/utils'

export interface FillBarProps {
  label?: string
  pct: number
}

export function FillBar({ label = 'Kelengkapan form', pct }: FillBarProps) {
  return (
    <div
      aria-live="polite"
      className={cn(
        'mt-4 rounded-[8px] border border-line bg-surface px-4 py-3',
      )}
    >
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-muted">{label}</span>
        <strong className="num font-semibold text-ink-strong">{pct}%</strong>
      </div>
      <ProgressBar value={pct} size="md" className="mt-2" />
    </div>
  )
}
