import { forwardRef } from 'react'
import type { SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ invalid, className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'min-h-11 w-full rounded-[6px] border border-control bg-surface px-3.5 py-2 text-base text-ink outline-none transition-[border-color,box-shadow] duration-180 md:text-sm',
        'focus:border-accent focus:ring-2 focus:ring-accent-light',
        invalid &&
          'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[var(--color-danger-soft)]',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
)

Select.displayName = 'Select'
