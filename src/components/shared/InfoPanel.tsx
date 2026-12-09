import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface InfoPanelField {
  label: ReactNode
  value: ReactNode
}

export interface InfoPanelProps {
  fields: InfoPanelField[]
  columns?: 1 | 2
  className?: string
}

function FieldRow({ label, value }: InfoPanelField) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line-2 py-2.5 text-sm last:border-none">
      <span className="text-muted">{label}</span>
      <span className="text-right font-semibold text-ink-strong">{value}</span>
    </div>
  )
}

export function InfoPanel({ fields, columns = 1, className }: InfoPanelProps) {
  return (
    <div
      className={cn(
        'grid gap-y-1',
        columns === 2
          ? 'grid-cols-2 gap-x-10 max-md:grid-cols-1'
          : 'grid-cols-1',
        className,
      )}
    >
      {fields.map((f, i) => (
        <FieldRow key={i} label={f.label} value={f.value} />
      ))}
    </div>
  )
}
