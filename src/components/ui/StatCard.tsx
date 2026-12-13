import type { ReactNode } from 'react'
import { cn, CARD_SHELL, formatAngka } from '@/lib/utils'
import { ProgressBar } from './ProgressBar'

export interface StatCardProps {
  caption: ReactNode
  value: ReactNode
  valueClassName?: string
  sub?: ReactNode
  badge?: ReactNode
  progress?: number
  barColor?: string
  className?: string
  /** Dipakai ketika StatCard duduk di dalam strip terbagi (tanpa bingkai kartu sendiri). */
  flush?: boolean
}

export function StatCard({
  caption,
  value,
  valueClassName,
  sub,
  badge,
  progress,
  barColor,
  className,
  flush = false,
}: StatCardProps) {
  const displayValue = typeof value === 'number' ? formatAngka(value) : value

  return (
    <div
      className={cn(
        flush ? 'p-5 max-md:p-4' : cn(CARD_SHELL, 'p-5 max-md:p-4'),
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted">{caption}</span>
        {badge}
      </div>
      <span
        className={cn(
          'num mt-1.5 block text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink-strong',
          valueClassName,
        )}
      >
        {displayValue}
      </span>
      {sub ? <div className="mt-1.5 text-xs text-muted">{sub}</div> : null}
      {progress != null ? (
        <ProgressBar value={progress} barColor={barColor} className="mt-3" />
      ) : null}
    </div>
  )
}
