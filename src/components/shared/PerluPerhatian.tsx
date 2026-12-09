import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { Button, EmptyState, Pill, SectionCard, Select } from '@/components/ui'
import { WARNING_CONFIG } from '@/lib/dashboard/warning.config'
import type { Warning } from '@/lib/dashboard/warning'
import { selectTopWarnings, warningTarget } from '@/lib/dashboard/warning'
import { SEVERITY_META } from '@/components/dashboard/severity'
import { cn, formatNamaWilayah } from '@/lib/utils'

interface Props {
  warnings: Warning[]
  regions?: string[]
  region?: string
  onRegionChange?: (region: string) => void
  limit?: number
  className?: string
}

export function PerluPerhatian({
  warnings,
  regions,
  region = 'all',
  onRegionChange,
  limit = WARNING_CONFIG.display.maxItems,
  className,
}: Props) {
  const [expanded, setExpanded] = useState(false)
  const { visible, all, hidden } = selectTopWarnings(warnings, limit)
  const rows = expanded ? all : visible
  const total = all.length

  const regionFilter =
    regions && onRegionChange ? (
      <Select
        value={region}
        onChange={(e) => onRegionChange(e.target.value)}
        aria-label="Filter wilayah peringatan"
        className="min-h-9.5! w-auto! py-1.5! text-sm! max-md:w-full!"
      >
        <option value="all">Semua kelurahan</option>
        {regions.map((r) => (
          <option key={r} value={r}>
            Kel. {formatNamaWilayah(r)}
          </option>
        ))}
      </Select>
    ) : null

  return (
    <SectionCard
      className={cn('flex flex-col', className)}
      bodyClassName="flex flex-1 flex-col justify-between"
      title={
        <span className="inline-flex items-baseline gap-2">
          <span>Perlu Perhatian</span>
          {total > 0 ? (
            <span className="num text-xs font-medium text-muted">
              {total} hal
            </span>
          ) : null}
        </span>
      }
      actions={regionFilter}
    >
      {rows.length === 0 ? (
        <EmptyState>
          Tidak ada hal yang perlu ditindaklanjuti saat ini.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line-2">
          {rows.map((w) => {
            const t = warningTarget(w)
            return (
              <li key={w.id}>
                <Link
                  to={t.to}
                  search={t.search as never}
                  hash={t.hash}
                  className="flex min-h-13 items-center justify-between gap-3 py-2.5 transition-colors duration-180 hover:bg-surface-warm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-ink-strong">
                      {w.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                      <Pill variant={SEVERITY_META[w.severity].variant}>
                        {SEVERITY_META[w.severity].label}
                      </Pill>
                      {w.region ? (
                        <span>· Kel. {formatNamaWilayah(w.region)}</span>
                      ) : null}
                      {w.description ? <span>· {w.description}</span> : null}
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    className="shrink-0 text-muted"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {hidden > 0 || expanded ? (
        <div className="mt-3 border-t border-line-2 pt-3">
          <Button
            variant="default"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="max-sm:w-full"
          >
            {expanded ? 'Tampilkan lebih sedikit' : `Lihat semua (${total})`}
          </Button>
        </div>
      ) : null}
    </SectionCard>
  )
}
