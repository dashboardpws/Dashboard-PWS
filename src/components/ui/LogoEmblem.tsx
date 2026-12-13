import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface LogoEmblemProps {
  children?: ReactNode
  className?: string
}

export function LogoEmblem({ children, className }: LogoEmblemProps) {
  return (
    <span
      className={cn(
        'grid size-9 flex-none place-items-center rounded-full border-2 border-accent bg-surface text-xs font-bold text-accent',
        className,
      )}
    >
      {children ?? 'PK'}
    </span>
  )
}
