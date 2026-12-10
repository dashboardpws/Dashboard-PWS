import { forwardRef } from 'react'
import type { InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface InputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size'
> {
  invalid?: boolean
  /** `sm` untuk grid padat (row panel peserta); bawaan ukuran nyaman 44px. */
  size?: 'md' | 'sm'
}

const SIZE_CLASS = {
  md: 'min-h-11 px-3.5 py-2 text-base md:text-sm',
  sm: 'min-h-10 px-3 py-1.5 text-sm',
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ invalid, size = 'md', className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full rounded-[6px] border border-control bg-surface text-ink outline-none transition-[border-color,box-shadow] duration-180',
        SIZE_CLASS[size],
        'placeholder:text-muted-soft focus:border-accent focus:ring-2 focus:ring-accent-light',
        invalid &&
          'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[var(--color-danger-soft)]',
        className,
      )}
      {...props}
    />
  ),
)

Input.displayName = 'Input'
