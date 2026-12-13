import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { cn, formatAngka, formatNamaWilayah } from '@/lib/utils'

export interface SummaryCardData {
  name: string
  title: string
  jiwa: number
  terlayani: number
  pct: number
  sub: string
  bg?: string
  barColor?: string
}

export interface KelurahanSectionProps {
  items: SummaryCardData[]
  emptyMessage?: ReactNode
  /** Kalau diisi, tiap kolom kelurahan dapat ditekan untuk membuka detail prioritas. */
  onSelect?: (name: string) => void
}

export function KelurahanSection({
  items,
  emptyMessage,
  onSelect,
}: KelurahanSectionProps) {
  if (items.length === 0) {
    return (
      <section className="mt-6">
        <h2 className="mb-3 text-base font-semibold text-ink-strong">
          Cakupan per Kelurahan
        </h2>
        <EmptyState>
          {emptyMessage ?? 'Belum ada data kelurahan aktif.'}
        </EmptyState>
      </section>
    )
  }

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-ink-strong">
          Cakupan per Kelurahan
        </h2>
      </div>

      {/* Satu panel terbagi garis 1px agar tidak membentuk empat kotak berulang */}
      <div className="grid grid-cols-4 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-lg:grid-cols-2 max-lg:divide-x-0 max-sm:grid-cols-1">
        {items.map((d, idx) => {
          const namaRapi = formatNamaWilayah(d.name)
          const cellBorder = cn(
            'max-lg:border-b max-lg:border-line max-lg:last:border-b-0',
            idx % 2 === 0 && 'max-lg:border-r max-sm:border-r-0',
            idx >= items.length - 2 && 'max-lg:border-b-0 max-sm:border-b',
            idx === items.length - 1 && 'max-sm:border-b-0',
          )

          const isi = (
            <div className="flex h-full flex-col justify-between p-4 transition-colors duration-180 group-hover:bg-accent-light/55">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-ink-strong">
                    Kel. {namaRapi}
                  </span>
                  <span className="num text-2xl font-semibold leading-none tracking-[-0.02em] text-ink-strong">
                    {d.pct === 0 && d.terlayani > 0 && d.jiwa > 0
                      ? `${Math.max(0.1, (d.terlayani / d.jiwa) * 100)
                          .toFixed(1)
                          .replace('.', ',')}%`
                      : `${d.pct}%`}
                  </span>
                </div>
                <ProgressBar
                  value={d.pct}
                  barColor={d.barColor}
                  className="mt-3"
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                <span className="num text-muted">
                  {formatAngka(d.terlayani)} dari {formatAngka(d.jiwa)} warga
                </span>
                {onSelect ? (
                  <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[var(--color-accent-ink)]">
                    <span>Prioritas</span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </span>
                ) : null}
              </div>
            </div>
          )

          return onSelect ? (
            <button
              key={d.name}
              type="button"
              onClick={() => onSelect(d.name)}
              aria-label={`Lihat prioritas Kelurahan ${namaRapi}`}
              className={cn(
                'group min-w-0 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent',
                cellBorder,
              )}
            >
              {isi}
            </button>
          ) : (
            <div key={d.name} className={cellBorder}>
              {isi}
            </div>
          )
        })}
      </div>
    </section>
  )
}
