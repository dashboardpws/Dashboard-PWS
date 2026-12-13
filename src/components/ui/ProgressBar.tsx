import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
  value: number
  size?: 'sm' | 'md'
  barClassName?: string
  barColor?: string
}

export function ProgressBar({
  value,
  size = 'sm',
  barClassName,
  barColor,
  className,
  ...props
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div
      className={cn(
        'overflow-hidden rounded-full bg-[var(--color-accent-track)]',
        size === 'sm' ? 'h-1.5' : 'h-2',
        className,
      )}
      {...props}
    >
      {clamped > 0 ? (
        <i
          className={cn(
            'block h-full rounded-full bg-accent transition-[width] duration-200',
            barClassName,
          )}
          style={{
            width: `${clamped}%`,
            ...(barColor ? { background: barColor } : {}),
          }}
        />
      ) : null}
    </div>
  )
}
