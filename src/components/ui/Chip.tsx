import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean
  dark?: boolean
  size?: 'md' | 'sm'
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(
  (
    {
      selected,
      dark,
      size = 'md',
      type = 'button',
      className,
      children,
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      aria-pressed={selected}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border transition-colors duration-180',
        'touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        size === 'md'
          ? 'min-h-11 px-3.5 py-2 text-sm'
          : 'min-h-10 px-3 py-1.5 text-sm',
        // `cn` hanya menggabungkan string tanpa tailwind-merge, jadi kelas
        // terpilih dan belum terpilih dipisah tegas agar tidak saling timpa.
        selected
          ? dark
            ? 'border-ink-strong bg-ink-strong font-semibold text-surface hover:bg-ink-strong'
            : 'border-accent bg-accent font-semibold text-on-accent hover:border-accent-hover hover:bg-accent-hover'
          : 'border-control bg-surface font-medium text-ink hover:border-ink-2 hover:bg-surface-2',
        className,
      )}
      {...props}
    >
      {selected ? (
        <Check size={15} strokeWidth={2.5} className="shrink-0" aria-hidden />
      ) : null}
      {children}
    </button>
  ),
)

Chip.displayName = 'Chip'
