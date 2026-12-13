import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Bell } from 'lucide-react'
import { Select } from '@/components/ui'
import { NotifikasiList } from './NotifikasiList'
import { FILTER_SEMUA, untukLonceng } from '@/lib/notifikasi/ringkasan'
import { useNotifikasi } from '@/hooks/notifikasi/use-notifikasi'
import type { FilterNotifikasi } from '@/lib/notifikasi/types'

export function NotifikasiBell() {
  const [open, setOpen] = useState(false)
  const [region, setRegion] = useState(FILTER_SEMUA)
  const ref = useRef<HTMLDivElement>(null)

  const filter: FilterNotifikasi = {
    severity: FILTER_SEMUA,
    type: FILTER_SEMUA,
    region,
  }
  const { warnings, regions, ringkasan, loading, error } = useNotifikasi(filter)

  useEffect(() => {
    if (!open) return
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handle)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', handle)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const { rows, hidden } = untukLonceng(warnings)
  const total = ringkasan.total
  const kritis = ringkasan.kritis

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={total > 0 ? `Notifikasi, ${total} aktif` : 'Notifikasi'}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] px-2 text-sm font-medium text-ink-2 transition-colors duration-180 hover:bg-surface-2 hover:text-ink-strong focus-visible:outline-2 focus-visible:outline-accent"
      >
        <Bell size={18} strokeWidth={1.8} aria-hidden="true" />
        {total > 0 ? (
          <span
            className={
              kritis > 0
                ? 'num text-xs font-semibold leading-none text-danger'
                : 'num text-xs font-semibold leading-none text-warn'
            }
          >
            {total > 99 ? '99+' : total}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Daftar notifikasi"
          className="absolute right-0 top-full z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] rounded-[8px] border border-line bg-surface shadow-[0_12px_28px_rgba(14,26,22,0.12)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="text-base font-semibold text-ink-strong">
              Notifikasi
            </div>
            <div className="num text-xs font-medium text-muted">
              {loading
                ? 'Memuat…'
                : total > 0
                  ? `${total} aktif`
                  : 'Semua beres'}
            </div>
          </div>

          {regions.length > 1 ? (
            <div className="border-b border-line px-4 py-2.5">
              <Select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label="Filter wilayah notifikasi"
                className="min-h-9.5 py-1.5 text-sm"
              >
                <option value={FILTER_SEMUA}>Semua wilayah</option>
                {regions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div className="max-h-96 overflow-auto p-3">
            {error ? (
              <p className="px-1 py-2 text-sm text-danger">{error}</p>
            ) : (
              <NotifikasiList
                warnings={rows}
                ringkas
                kosong="Tidak ada notifikasi untuk wilayah ini."
              />
            )}
          </div>

          <div className="border-t border-line p-2.5">
            {hidden > 0 ? (
              <p className="px-2 pb-1.5 text-xs text-muted">
                +{hidden} notifikasi lainnya
              </p>
            ) : null}
            <Link
              to="/notifikasi"
              onClick={() => setOpen(false)}
              className="flex min-h-10 items-center justify-center rounded-lg px-3 text-sm font-semibold text-accent transition-colors hover:bg-accent-light"
            >
              Lihat semua notifikasi
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  )
}
