import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface PeringatanBoxProps {
  children: ReactNode
  className?: string
  align?: 'start' | 'center'
  icon?: ReactNode | null
}

export function PeringatanBox({
  children,
  className,
  align = 'start',
  icon = <AlertTriangle className="mt-0.5 w-4 h-4 shrink-0" />,
}: PeringatanBoxProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive',
        align === 'center' && 'items-center',
        className,
      )}
    >
      {icon}
      {typeof children === 'string' ? <span>{children}</span> : children}
    </div>
  )
}
