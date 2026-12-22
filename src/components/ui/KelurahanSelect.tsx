import type { ChangeEvent } from 'react'
import { KELS } from '@/lib/constants'
import { normalisasiWilayah } from '@/lib/utils'
import { Select } from './Select'

export interface KelurahanSelectProps {
  value: string
  onChange: (kel: string) => void
  allowSemua?: boolean
  /** Opsi kelurahan dinamis (mis. dari basis data di luar KELS) agar nilai terpilih tidak hilang dari dropdown. */
  opsiTambahan?: readonly string[]
  ariaLabel?: string
  className?: string
}

export function KelurahanSelect({
  value,
  onChange,
  allowSemua = true,
  opsiTambahan = [],
  ariaLabel = 'Filter kelurahan',
  className,
}: KelurahanSelectProps) {
  const set = (e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)
  const opsi: string[] = [...KELS]
  const sudahAda = new Set(opsi.map(normalisasiWilayah))
  for (const ekstra of opsiTambahan) {
    const bersih = ekstra.trim()
    if (!bersih || bersih === 'all') continue
    const kunci = normalisasiWilayah(bersih)
    if (!sudahAda.has(kunci)) {
      sudahAda.add(kunci)
      opsi.push(bersih)
    }
  }
  return (
    <Select
      value={value}
      onChange={set}
      aria-label={ariaLabel}
      className={className}
    >
      {allowSemua ? <option value="all">Semua kelurahan</option> : null}
      {opsi.map((k) => (
        <option key={k} value={k}>
          {k}
        </option>
      ))}
    </Select>
  )
}
