import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean
  dark?: boolean
  size?: 'md' | 'sm'
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(
  (
    { selected, dark, size = 'md', type = 'button', className, ...props },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      aria-pressed={selected}
      className={cn(
        'cursor-pointer rounded-[6px] border border-control bg-surface font-medium text-ink transition-colors duration-180',
        'touch-manipulation hover:border-ink-2 hover:bg-surface-2',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        size === 'md'
          ? 'min-h-11 px-3.5 py-2 text-sm'
          : 'min-h-10 px-3 py-1.5 text-sm',
        selected &&
          (dark
            ? 'border-ink-strong bg-ink-strong text-surface hover:bg-ink-strong'
            : 'border-accent bg-accent-light font-semibold text-[var(--color-accent-ink)] hover:bg-accent-light'),
        className,
      )}
      {...props}
    />
  ),
)

Chip.displayName = 'Chip'
