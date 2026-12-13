import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface EmptyStateProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'title'
> {
  title?: ReactNode
  children?: ReactNode
}

export function EmptyState({
  title,
  children,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-dashed border-control bg-surface-warm px-4 py-6 text-center text-sm text-muted',
        className,
      )}
      {...props}
    >
      {title ? <p className="font-semibold text-ink">{title}</p> : null}
      {children ? (
        <div className={title ? 'mt-1' : undefined}>{children}</div>
      ) : null}
    </div>
  )
}
