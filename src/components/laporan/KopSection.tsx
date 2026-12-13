import type { ReactNode } from 'react'
import { Copy, Download, Printer } from 'lucide-react'
import { SectionCard, Button, FormField, Input } from '@/components/ui'

export interface KopSectionProps {
  title: string
  sub?: string
  judul: string
  setJudul: (v: string) => void
  judulLabel: string
  ttdNama: string
  setTtdNama: (v: string) => void
  ttdJabatan: string
  setTtdJabatan: (v: string) => void
  countText: ReactNode
  csvLabel?: string
  onDownloadCsv: () => void
  onCopySummary: () => void
  onCetak?: () => void
}

export function KopSection({
  title,
  sub,
  judul,
  setJudul,
  judulLabel,
  ttdNama,
  setTtdNama,
  ttdJabatan,
  setTtdJabatan,
  countText,
  csvLabel = 'Unduh CSV',
  onDownloadCsv,
  onCopySummary,
  onCetak,
}: KopSectionProps) {
  return (
    <SectionCard className="no-print" title={title} sub={sub}>
      <div className="grid grid-cols-3 gap-3.5 max-md:grid-cols-1">
        <FormField label={judulLabel}>
          <Input
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            placeholder="Judul kop surat"
          />
        </FormField>
        <FormField label="Nama penanda tangan">
          <Input
            value={ttdNama}
            onChange={(e) => setTtdNama(e.target.value)}
            placeholder="cth. dr. Siti Rahmawati"
          />
        </FormField>
        <FormField label="Jabatan">
          <Input
            value={ttdJabatan}
            onChange={(e) => setTtdJabatan(e.target.value)}
            placeholder="cth. Kepala Puskesmas"
          />
        </FormField>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-line-2 pt-4 max-md:flex-col max-md:items-stretch">
        <span className="num text-xs font-medium text-muted">{countText}</span>
        <div className="ml-auto flex flex-wrap items-center gap-2 max-md:ml-0 max-md:grid max-md:grid-cols-1">
          <Button size="sm" variant="default" onClick={onCopySummary}>
            <Copy size={15} aria-hidden="true" />
            <span>Salin ringkasan</span>
          </Button>
          <Button size="sm" variant="default" onClick={onDownloadCsv}>
            <Download size={15} aria-hidden="true" />
            <span>{csvLabel}</span>
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={onCetak ?? (() => window.print())}
          >
            <Printer size={15} aria-hidden="true" />
            <span>Cetak / PDF</span>
          </Button>
        </div>
      </div>
    </SectionCard>
  )
}
