import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface HistoryRowProps extends HTMLAttributes<HTMLDivElement> {
  layout?: 'row' | 'stack'
}

export function HistoryRow({
  layout = 'row',
  className,
  children,
  ...props
}: HistoryRowProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-line bg-surface-warm px-4 py-3 text-sm',
        layout === 'row' ? 'flex flex-wrap items-center gap-3' : 'grid gap-1',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
