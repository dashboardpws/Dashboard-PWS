import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Card } from './Card'
import { CardHeader } from './CardHeader'

export interface SectionCardProps {
  title: ReactNode
  sub?: ReactNode
  actions?: ReactNode
  className?: string
  bodyClassName?: string
  children?: ReactNode
}

export function SectionCard({
  title,
  sub,
  actions,
  className,
  bodyClassName,
  children,
}: SectionCardProps) {
  return (
    <Card className={cn('mt-6 max-md:mt-5', className)}>
      <CardHeader title={title} sub={sub} actions={actions} />
      {children ? (
        <div className={cn('mt-4', bodyClassName)}>{children}</div>
      ) : null}
    </Card>
  )
}
