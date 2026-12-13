import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean
  bordered?: boolean
}

export function Card({
  padded = true,
  bordered = true,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl bg-surface',
        bordered && 'border border-line',
        padded && 'p-5 max-md:p-4',
        className,
      )}
      {...props}
    />
  )
}
