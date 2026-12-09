import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import type { BreadcrumbItem } from '@/components/ui/Breadcrumb'

export interface DetailHeaderProps {
  breadcrumb?: BreadcrumbItem[]
  onBack?: () => void
  title: ReactNode
  meta?: ReactNode
  actions?: ReactNode
}

export function DetailHeader({
  breadcrumb,
  onBack,
  title,
  meta,
  actions,
}: DetailHeaderProps) {
  return (
    <div className="border-b border-line pb-4">
      {breadcrumb?.length ? <Breadcrumb items={breadcrumb} /> : null}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {onBack ? (
          <Button
            size="sm"
            variant="default"
            onClick={onBack}
            aria-label="Kembali"
          >
            <ArrowLeft size={17} aria-hidden="true" />
            <span>Kembali</span>
          </Button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="m-0 text-2xl font-bold leading-tight tracking-[-0.025em] text-ink-strong">
            {title}
          </h1>
        </div>
        {actions ? (
          <div className="ml-auto flex flex-wrap items-center gap-2 max-md:w-full">
            {actions}
          </div>
        ) : null}
      </div>
      {meta ? <div className="mt-2 text-sm text-muted">{meta}</div> : null}
    </div>
  )
}
