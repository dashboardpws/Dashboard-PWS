import type { ChangeEvent } from 'react'
import { KELS } from '@/lib/constants'
import { Select } from './Select'

export interface KelurahanSelectProps {
  value: string
  onChange: (kel: string) => void
  allowSemua?: boolean
  ariaLabel?: string
  className?: string
}

export function KelurahanSelect({
  value,
  onChange,
  allowSemua = true,
  ariaLabel = 'Filter kelurahan',
  className,
}: KelurahanSelectProps) {
  const set = (e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)
  return (
    <Select
      value={value}
      onChange={set}
      aria-label={ariaLabel}
      className={className}
    >
      {allowSemua ? <option value="all">Semua kelurahan</option> : null}
      {KELS.map((k) => (
        <option key={k}>{k}</option>
      ))}
    </Select>
  )
}
