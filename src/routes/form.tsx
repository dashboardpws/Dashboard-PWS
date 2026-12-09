import { createFileRoute, Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { AppShell } from '@/components/layout'
import { PageHeader, Badge, EmptyState } from '@/components/ui'
import { useAsyncData } from '@/hooks/use-async-data'
import { listFormulir } from '@/lib/api/server-fns'
import type { BarisFormulirTerisi } from '@/lib/server/survey/form-runtime.server'
import { requireAuth } from '@/lib/auth/auth'

function opsiSearch(search: Record<string, unknown>): { jenis: string } {
  return { jenis: typeof search.jenis === 'string' ? search.jenis : '' }
}

export const Route = createFileRoute('/form')({
  beforeLoad: requireAuth,
  validateSearch: (search: Record<string, unknown>) => opsiSearch(search),
  component: DaftarFormulir,
})

function jumlah(nilai: number): number {
  const angka = Number(nilai)
  return Number.isFinite(angka) ? angka : 0
}

function DaftarFormulir() {
  const {
    data: rows,
    loading,
    error,
  } = useAsyncData(() => listFormulir(), [], [] as BarisFormulirTerisi[], {
    mapError: (err: unknown) =>
      err instanceof Error && err.message
        ? err.message
        : 'Gagal memuat daftar formulir.',
  })

  const { jenis } = Route.useSearch()

  const filteredRows = rows.filter((row) => {
    if (jenis === 'kunjungan') return row.subjekWargaWajib === true
    if (jenis === 'kegiatan') return row.subjekWargaWajib === false
    return true
  })

  const titleMap: Record<string, string> = {
    kunjungan: 'Formulir Kunjungan Rumah',
    kegiatan: 'Formulir Kegiatan Posyandu',
    '': 'Formulir',
  }

  return (
    <AppShell>
      <PageHeader title={titleMap[jenis] ?? 'Formulir'} />

      <div className="mt-5" data-tour="form-list">
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        {loading ? (
          <p className="text-sm text-muted">Memuat daftar formulir…</p>
        ) : null}

        {!loading && filteredRows.length === 0 ? (
          <EmptyState title="Belum ada formulir yang tersedia.">
            <p>Terbitkan formulir terlebih dahulu di menu Kelola.</p>
          </EmptyState>
        ) : null}

        {filteredRows.length > 0 ? (
          <ul className="grid gap-3">
            {filteredRows.map((row) => (
              <li key={row.formVersionId}>
                <Link
                  to="/isi/$formVersionId"
                  params={{ formVersionId: row.formVersionId }}
                  className="flex min-h-16 items-center justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3.5 transition-colors hover:border-accent hover:bg-surface-warm"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink-strong">
                        {row.nama}
                      </span>
                      <Badge variant="ok">Versi {row.version}</Badge>
                    </div>
                    {row.deskripsi ? (
                      <p className="mt-1 text-sm text-muted">{row.deskripsi}</p>
                    ) : null}
                    <div className="num mt-1 text-[13px] text-muted">
                      {jumlah(row.jumlahSection)} bagian ·{' '}
                      {jumlah(row.jumlahField)} pertanyaan
                    </div>
                  </div>
                  <ChevronRight
                    size={18}
                    className="shrink-0 text-muted"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </AppShell>
  )
}
