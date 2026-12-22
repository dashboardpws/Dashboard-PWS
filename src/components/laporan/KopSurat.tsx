import type { ReactNode } from 'react'
import { KopBrandRow } from './KopBrandRow'
import { TandaTangan } from './TandaTangan'

export interface KopSuratProps {
  judul: string
  subtitle: ReactNode
  ttdNama: string
  ttdJabatan: string
  children: ReactNode
}

export function KopSurat({
  judul,
  subtitle,
  ttdNama,
  ttdJabatan,
  children,
}: KopSuratProps) {
  return (
    // Hanya tampil saat cetak/PDF agar tabel pratinjau tidak menduplikasi daftar di layar.
    <div className="kop-surat mt-6 hidden rounded-[8px] border border-line bg-surface p-6 text-sm max-md:p-4 print:block">
      <KopBrandRow className="flex flex-wrap items-start justify-between gap-3 border-b border-line-2 pb-4" />
      <div className="mt-5 text-center">
        <strong className="text-base font-semibold text-ink-strong">
          {judul}
        </strong>
        <div className="mt-1 text-xs text-muted">{subtitle}</div>
      </div>
      {children}
      <TandaTangan nama={ttdNama} jabatan={ttdJabatan} />
    </div>
  )
}
