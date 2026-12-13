import type { ReactNode } from 'react'
import { TimelineItem } from '@/components/ui/TimelineItem'

export interface TimelineEntry {
  date?: ReactNode
  title: ReactNode
  description?: ReactNode
  done?: boolean
}

export interface TimelineProps {
  title?: ReactNode
  items: TimelineEntry[]
}

export function Timeline({ items }: TimelineProps) {
  return (
    <div className="flex flex-col">
      {items.map((item, i) => (
        <TimelineItem key={i} last={i === items.length - 1} {...item} />
      ))}
    </div>
  )
}
