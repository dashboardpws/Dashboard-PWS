import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface FieldHintProps {
  text: ReactNode
  className?: string
}

export function FieldHint({ text, className }: FieldHintProps) {
  const [terbuka, setTerbuka] = useState(false)
  const id = useId()

  return (
    <span
      className={cn('relative inline-flex shrink-0 align-middle', className)}
    >
      <span
        role="button"
        tabIndex={0}
        aria-label="Lihat petunjuk pengisian"
        aria-expanded={terbuka}
        aria-describedby={terbuka ? id : undefined}
        onFocus={() => setTerbuka(true)}
        onBlur={() => setTerbuka(false)}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          event.currentTarget.focus()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') event.currentTarget.blur()
        }}
        className="inline-flex h-5 w-5 cursor-help items-center justify-center rounded-full text-muted outline-none transition-colors hover:text-accent focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Info className="h-4 w-4" aria-hidden="true" />
      </span>
      {terbuka ? (
        <span
          id={id}
          role="tooltip"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
          className="absolute left-0 top-full z-30 mt-1.5 w-max max-w-[min(20rem,calc(100vw-3rem))] rounded-lg border border-line bg-surface px-3 py-2.5 text-left text-[13px] font-normal leading-snug text-ink shadow-[0_8px_20px_rgba(16,23,20,0.12)]"
        >
          {text}
        </span>
      ) : null}
    </span>
  )
}
