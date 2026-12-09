import { CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'

export interface SuccessPanelProps {
  title?: ReactNode
  message?: ReactNode
  children?: ReactNode
}

export function SuccessPanel({
  title = 'Data berhasil disimpan.',
  message,
  children,
}: SuccessPanelProps) {
  return (
    <div className="mt-5 rounded-xl border border-accent-border bg-accent-light p-5 text-center">
      <div className="grid justify-items-center gap-2">
        <CheckCircle2 className="size-9 text-accent" aria-hidden="true" />
        <div className="text-lg font-semibold text-ink-strong">{title}</div>
        {message ? (
          <div className="max-w-[520px] text-sm leading-relaxed text-ink-2">
            {message}
          </div>
        ) : null}
      </div>
      {children ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 max-sm:flex-col max-sm:items-stretch">
          {children}
        </div>
      ) : null}
    </div>
  )
}
