import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface TabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
}

/* Tab garis bawah Accent Ladder: indikator 2px, area sentuh >= 44px */
export const Tab = forwardRef<HTMLButtonElement, TabProps>(
  ({ active, type = 'button', className, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-pressed={active}
      className={cn(
        'min-h-11 shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-4 py-2.5 text-sm transition-colors duration-180 focus-visible:outline-2 focus-visible:outline-accent max-sm:px-3',
        active
          ? 'border-accent font-semibold text-[var(--color-accent-ink)]'
          : 'border-transparent font-medium text-muted hover:text-ink-strong',
        className,
      )}
      {...props}
    />
  ),
)

Tab.displayName = 'Tab'
