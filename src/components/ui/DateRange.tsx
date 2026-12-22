import { Input } from './Input'

const KELAS = 'max-w-42.5 max-md:max-w-none'

export interface DateRangeProps {
  dari: string
  sampai: string
  onDari: (v: string) => void
  onSampai: (v: string) => void
  className?: string
}

export function DateRange({
  dari,
  sampai,
  onDari,
  onSampai,
  className,
}: DateRangeProps) {
  return (
    <>
      <Input
        type="date"
        value={dari}
        max={sampai || undefined}
        onChange={(e) => onDari(e.target.value)}
        aria-label="Tanggal awal"
        className={className ?? KELAS}
      />
      <Input
        type="date"
        value={sampai}
        min={dari || undefined}
        onChange={(e) => onSampai(e.target.value)}
        aria-label="Tanggal akhir"
        className={className ?? KELAS}
      />
    </>
  )
}
