import type { ReactNode } from 'react'
import { Button } from './Button'

export interface SaveBarProps {
  onReset: () => void
  onSubmit: () => void
  disabled?: boolean
  /**
   * Tampilkan spinner pada tombol simpan. Mantine juga menonaktifkan tombol
   * selama `loading`, jadi klik berulang tidak memicu submit kedua.
   */
  loading?: boolean
  submitLabel: ReactNode
  children?: ReactNode
}

export function SaveBar({
  onReset,
  onSubmit,
  disabled,
  loading,
  submitLabel,
  children,
}: SaveBarProps) {
  return (
    <div className="flex w-full flex-wrap items-center justify-end gap-2.5 max-md:flex-col-reverse max-md:items-stretch">
      <Button variant="default" onClick={onReset} disabled={disabled}>
        Reset
      </Button>
      {children}
      <Button
        variant="primary"
        onClick={onSubmit}
        disabled={disabled}
        loading={loading}
      >
        {submitLabel}
      </Button>
    </div>
  )
}
