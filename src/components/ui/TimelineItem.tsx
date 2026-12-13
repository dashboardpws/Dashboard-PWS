import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface TimelineItemProps {
  date?: ReactNode
  title: ReactNode
  description?: ReactNode
  done?: boolean
  last?: boolean
}

export function TimelineItem({
  date,
  title,
  description,
  done = true,
  last,
}: TimelineItemProps) {
  return (
    <div
      className={cn(
        'relative ml-2 flex gap-3 border-l-2 py-2.5 pl-4',
        last ? 'border-l-transparent' : 'border-line',
        !done && 'opacity-75',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute -left-[6px] top-3.5 h-2.5 w-2.5 rounded-full border-2 border-surface',
          done ? 'bg-accent' : 'bg-muted',
        )}
      />
      <div className="min-w-0">
        {date ? (
          <div className="num text-[13px] font-medium text-muted">{date}</div>
        ) : null}
        <div className="mt-0.5 text-sm font-semibold text-ink-strong">
          {title}
        </div>
        {description ? (
          <div className="mt-0.5 text-[13px] text-muted">{description}</div>
        ) : null}
      </div>
    </div>
  )
}
