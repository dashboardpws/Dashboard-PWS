import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface PageHeaderProps {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}

export function PageHeader({
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-start justify-between gap-4 max-md:flex-col max-md:items-stretch',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="m-0 text-[30px] font-bold leading-[1.15] tracking-[-0.03em] text-ink-strong max-sm:text-2xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-muted">
            {description}
          </p>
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
