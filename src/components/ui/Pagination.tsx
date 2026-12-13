import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'

export interface PaginationProps {
  info?: ReactNode
  prevText?: ReactNode
  nextText?: ReactNode
  canPrev?: boolean
  canNext?: boolean
  onPrev?: () => void
  onNext?: () => void
  className?: string
}

export function Pagination({
  info,
  prevText,
  nextText,
  canPrev = false,
  canNext = false,
  onPrev,
  onNext,
  className,
}: PaginationProps) {
  return (
    <div
      className={
        className ??
        'flex flex-wrap items-center justify-between gap-3 border-t border-line-2 px-4 py-3.5 max-sm:px-3'
      }
    >
      {onPrev ? (
        <Button
          size="sm"
          variant="default"
          disabled={!canPrev}
          onClick={onPrev}
        >
          {prevText ?? (
            <>
              <ChevronLeft size={16} aria-hidden="true" />
              <span>Sebelumnya</span>
            </>
          )}
        </Button>
      ) : null}
      {info ? (
        <span className="num text-xs font-medium text-muted">{info}</span>
      ) : null}
      {onNext ? (
        <Button
          size="sm"
          variant="default"
          disabled={!canNext}
          onClick={onNext}
        >
          {nextText ?? (
            <>
              <span>Berikutnya</span>
              <ChevronRight size={16} aria-hidden="true" />
            </>
          )}
        </Button>
      ) : null}
    </div>
  )
}
