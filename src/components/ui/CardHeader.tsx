import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface CardHeaderProps {
  title: ReactNode
  sub?: ReactNode
  actions?: ReactNode
  className?: string
}

export function CardHeader({
  title,
  sub,
  actions,
  className,
}: CardHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 max-md:items-start',
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-base font-semibold leading-snug text-ink-strong">
          {title}
        </h2>
        {sub ? (
          <p className="mt-1 text-sm leading-relaxed text-muted">{sub}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 max-md:w-full">
          {actions}
        </div>
      ) : null}
    </div>
  )
}
