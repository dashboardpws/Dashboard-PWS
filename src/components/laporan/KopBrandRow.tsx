import brandIcon from '@/assets/brandIcon.png'
import { APP_BRAND } from '@/lib/constants'
import { BRAND_ADDRESS, TODAY } from '@/lib/laporan/report-shared'

export interface KopBrandRowProps {
  className?: string
}

export function KopBrandRow({
  className = 'flex flex-wrap items-start justify-between gap-3',
}: KopBrandRowProps) {
  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <img
          src={brandIcon}
          alt="Logo Puskesmas Trajeng"
          className="h-9 w-9 shrink-0 object-contain"
        />
        <div className="text-xs leading-snug">
          <strong className="block text-sm font-semibold text-ink-strong">
            {APP_BRAND.name} · {APP_BRAND.region}
          </strong>
          <span className="text-muted">{BRAND_ADDRESS}</span>
        </div>
      </div>
      <span className="num text-xs text-muted">Dicetak: {TODAY}</span>
    </div>
  )
}
