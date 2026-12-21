import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import type { SasaranSuggestion } from '@/lib/kunjungan-rumah/sasaran/warga-row'

export interface SaranWargaDropdownProps {
  rows: SasaranSuggestion[]
  busy: boolean
  onPilih: (row: SasaranSuggestion) => void
  onTutup?: () => void
  tampilkanAlamat?: boolean
  tampilkanKelurahan?: boolean
  anchorRef?: RefObject<HTMLElement | null>
}

export function SaranWargaDropdown({
  rows,
  busy,
  onPilih,
  onTutup,
  tampilkanAlamat = false,
  tampilkanKelurahan = false,
  anchorRef,
}: SaranWargaDropdownProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!onTutup) return
    const klik = (e: MouseEvent) => {
      const target = e.target as Node | null
      if (ref.current?.contains(target)) return
      if (target && anchorRef?.current?.contains(target)) return
      onTutup()
    }
    document.addEventListener('mousedown', klik)
    return () => document.removeEventListener('mousedown', klik)
  }, [onTutup, anchorRef])

  if (!busy && rows.length === 0) return null

  return (
    <div
      ref={ref}
      className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-[8px] border border-line bg-surface shadow-[0_12px_28px_rgba(14,26,22,0.12)]"
    >
      {busy ? (
        <p className="px-3.5 py-2.5 text-xs text-muted">
          Mencari data sasaran...
        </p>
      ) : null}
      {rows.map((r) => (
        <button
          key={r.rawId}
          type="button"
          onClick={() => onPilih(r)}
          className="block w-full cursor-pointer border-b border-line-2 px-3.5 py-2.5 text-left transition-colors duration-180 last:border-none hover:bg-accent-light"
        >
          <span className="block text-sm font-semibold text-ink-strong">
            {r.namaArt || r.namaKk || '-'}
          </span>
          <span className="num block text-xs text-muted">
            {r.nik ? `NIK ${r.nik}` : 'NIK belum ada'} · KK {r.namaKk || '-'}
            {tampilkanKelurahan && r.kelurahan ? ` · ${r.kelurahan}` : ''}
          </span>
          {tampilkanAlamat && r.alamat ? (
            <span className="block text-xs text-muted">{r.alamat}</span>
          ) : null}
        </button>
      ))}
    </div>
  )
}
