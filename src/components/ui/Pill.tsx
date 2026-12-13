import type { HTMLAttributes } from 'react'
import { cn, STATUS_DOT_CLASS, STATUS_TEXT_CLASS } from '@/lib/utils'
import type { PillVariant } from '@/lib/utils'

export interface PillProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: PillVariant
  shape?: 'md' | 'pill'
  size?: 'xs' | 'sm' | 'md'
  bold?: boolean
}

/**
 * Penanda status tipografis (titik semantik + teks berwarna, tanpa kapsul/kotak
 * dekoratif agar daftar dan kartu tetap bersih dan tidak ramai bingkai).
 */
export function Pill({
  variant = 'pending',
  bold = true,
  className,
  children,
  ...props
}: PillProps) {
  return (
    <span
      className={cn(
        'inline-flex flex-none items-center gap-1.5 whitespace-nowrap text-xs leading-snug',
        bold ? 'font-semibold' : 'font-medium',
        STATUS_TEXT_CLASS[variant],
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'h-1.5 w-1.5 shrink-0 rounded-full',
          STATUS_DOT_CLASS[variant],
        )}
      />
      <span>{children}</span>
    </span>
  )
}
