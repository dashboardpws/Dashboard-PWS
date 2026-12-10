import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { EmptyState, Pill } from '@/components/ui'
import {
  SEVERITY_META,
  WARNING_TYPE_ICON,
  WARNING_TYPE_LABEL,
} from '@/components/dashboard/severity'
import { warningTarget } from '@/lib/dashboard/warning'
import type { Warning } from '@/lib/dashboard/warning'
import { cn, formatNamaWilayah } from '@/lib/utils'

export interface NotifikasiListProps {
  warnings: Warning[]
  kosong?: ReactNode
  ringkas?: boolean
  className?: string
}

export function NotifikasiList({
  warnings,
  kosong,
  ringkas,
  className,
}: NotifikasiListProps) {
  if (warnings.length === 0) {
    return (
      <EmptyState className={className}>
        {kosong ?? 'Tidak ada notifikasi aktif.'}
      </EmptyState>
    )
  }

  return (
    <ul className={cn('divide-y divide-line-2', className)}>
      {warnings.map((w) => {
        const target = warningTarget(w)
        const Ikon = WARNING_TYPE_ICON[w.type]
        return (
          <li key={w.id}>
            <Link
              to={target.to}
              search={target.search as never}
              hash={target.hash}
              className={cn(
                'flex items-start gap-3 transition-colors duration-180 hover:bg-surface-warm',
                ringkas ? 'rounded-[6px] px-2.5 py-2.5' : 'min-h-14 py-3.5',
              )}
            >
              <Ikon
                size={18}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0 text-muted"
                aria-hidden="true"
              />

              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-ink-strong">
                  {w.title}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                  <Pill variant={SEVERITY_META[w.severity].variant}>
                    {SEVERITY_META[w.severity].label}
                  </Pill>
                  {!ringkas ? (
                    <span>· {WARNING_TYPE_LABEL[w.type]}</span>
                  ) : null}
                  {w.region ? (
                    <span>· Kel. {formatNamaWilayah(w.region)}</span>
                  ) : null}
                  {w.description && !ringkas ? (
                    <span>· {w.description}</span>
                  ) : null}
                </div>
              </div>

              <ChevronRight
                size={16}
                className="mt-1 shrink-0 text-muted"
                aria-hidden="true"
              />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
