import { Link } from '@tanstack/react-router'
import { CalendarClock, Pencil } from 'lucide-react'
import { Pill } from '@/components/ui'
import { fmtDate, formatNamaWilayah } from '@/lib/utils'
import type { JadwalItem } from '@/lib/dashboard/warning'

interface Props {
  items: JadwalItem[]
}

export function JadwalTerlewatList({ items }: Props) {
  const urut = [...items].sort((a, b) => a.tanggal.localeCompare(b.tanggal))

  return (
    <ul className="divide-y divide-line-2">
      {urut.map((item) => (
        <li
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-3 py-3.5"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <CalendarClock
              size={18}
              strokeWidth={1.8}
              className="mt-1 shrink-0 text-muted"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm font-semibold text-ink-strong">
                  {item.nama}
                </span>
                <Pill variant="tindak">Terlambat</Pill>
              </div>
              <div className="num mt-0.5 text-xs text-muted">
                {item.nik ? `NIK ${item.nik} · ` : ''}
                Kel. {formatNamaWilayah(item.kelurahan)} · Jadwal{' '}
                {fmtDate(item.tanggal)}
              </div>
            </div>
          </div>

          <Link
            to="/kunjungan-rumah/$id"
            params={{ id: item.id }}
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-[6px] border border-control bg-surface px-3.5 text-sm font-semibold text-ink transition-colors duration-180 hover:border-accent hover:text-[var(--color-accent-ink)] max-sm:w-full max-sm:justify-center"
          >
            <Pencil size={14} aria-hidden="true" />
            <span>Perbarui</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
