import { createFileRoute, Link } from '@tanstack/react-router'
import { Download, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { getSasaranList } from '@/lib/api/server-fns'
import type { SasaranListResult, SasaranListRow } from '@/lib/api/server-fns'
import {
  bacaCacheDaftarSasaran,
  hapusCacheDaftarSasaran,
  simpanCacheDaftarSasaran,
} from '@/lib/sasaran/cache-daftar'
import { requireAuth } from '@/lib/auth/auth'
import { PAGE_SIZE } from '@/lib/constants'
import {
  downloadCsv,
  fmtDate,
  formatAngka,
  formatNamaWilayah,
} from '@/lib/utils'
import { DataTable } from '@/components/shared'
import { MobileRow, Td, Tr } from '@/components/shared/DataTable'
import {
  KelurahanSelect,
  PageHeader,
  Button,
  Input,
  Select,
  StatusBadge,
} from '@/components/ui'

const DEBOUNCE_MS = 500
const CACHE_VALID_MS = 5 * 60 * 1000

function TandaPerluUpdate() {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warn">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn"
      />
      <span>Perlu update NIK</span>
    </span>
  )
}

function opsiSearch(search: Record<string, unknown>): {
  q?: string
  status?: string
  kel?: string
  page?: number
} {
  const q = typeof search.q === 'string' ? search.q : undefined
  const status = typeof search.status === 'string' ? search.status : undefined
  const kel = typeof search.kel === 'string' ? search.kel : undefined
  const page =
    typeof search.page === 'number' && search.page > 0 ? search.page : undefined
  return { q, status, kel, page }
}

export const Route = createFileRoute('/sasaran/')({
  beforeLoad: requireAuth,
  validateSearch: (search: Record<string, unknown>) => opsiSearch(search),
  component: Sasaran,
})

function Sasaran() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const q = search.q ?? ''
  const status = search.status ?? 'all'
  const kel = search.kel ?? 'all'
  const pageIn = search.page ?? 1

  const [queryDraft, setQueryDraft] = useState(q)
  useEffect(() => setQueryDraft(q), [q])
  useEffect(() => {
    if (queryDraft === q) return
    const timer = setTimeout(() => setFilter({ q: queryDraft }), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [queryDraft, q, search.status, search.kel, pageIn])

  const setFilter = (
    patch: Partial<{ q: string; status: string; kel: string; page: number }>,
  ) => {
    const ubahFilter =
      patch.q !== undefined ||
      patch.status !== undefined ||
      patch.kel !== undefined
    navigate({
      search: {
        ...{ q, status, kel },
        ...patch,
        page: ubahFilter ? 1 : (patch.page ?? pageIn),
      },
    })
  }

  const adaFilter = q !== '' || status !== 'all' || kel !== 'all'

  const reset = () => {
    setQueryDraft('')
    setFilter({ q: '', status: 'all', kel: 'all', page: 1 })
  }

  const kunciCache = JSON.stringify([q, status, kel, pageIn])
  const [data, setData] = useState<SasaranListResult>({
    rows: [] as SasaranListRow[],
    total: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cacheReset, setCacheReset] = useState(0)
  const cacheResetTerakhir = useRef(0)
  const versiPermintaan = useRef(0)

  useEffect(() => {
    const idPermintaan = ++versiPermintaan.current
    const masihAktif = () => versiPermintaan.current === idPermintaan
    const paksaMuat = cacheReset > cacheResetTerakhir.current
    if (paksaMuat) cacheResetTerakhir.current = cacheReset
    const muat = async () => {
      setLoading(true)
      setError(null)
      const cache = paksaMuat ? null : await bacaCacheDaftarSasaran(kunciCache)
      if (!masihAktif()) return
      if (cache) {
        setData(cache.hasil)
        const pageTerakhir = Math.max(
          1,
          Math.ceil(cache.hasil.total / PAGE_SIZE),
        )
        if (pageIn > pageTerakhir) {
          setFilter({ page: pageTerakhir })
          return
        }
        if (Date.now() - cache.disimpan < CACHE_VALID_MS) {
          setLoading(false)
          return
        }
        setLoading(false)
      }
      try {
        const hasil = await getSasaranList({
          data: { q, status, kel, page: pageIn },
        })
        if (!masihAktif()) return
        setData(hasil)
        void simpanCacheDaftarSasaran(kunciCache, hasil)
        const pageTerakhir = Math.max(1, Math.ceil(hasil.total / PAGE_SIZE))
        if (pageIn > pageTerakhir) setFilter({ page: pageTerakhir })
      } catch {
        if (masihAktif()) setError('Gagal memuat data. Coba lagi.')
      } finally {
        if (masihAktif()) setLoading(false)
      }
    }
    void muat()
    return () => {
      if (masihAktif()) versiPermintaan.current++
    }
  }, [kunciCache, q, status, kel, pageIn, cacheReset])

  const rows = data.rows
  const total = data.total
  const maxPage = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(pageIn, maxPage)

  const resetCache = async () => {
    await hapusCacheDaftarSasaran()
    setCacheReset((versi) => versi + 1)
  }

  const exportAllCsv = async () => {
    const all = await getSasaranList({
      data: { q, status, kel, all: true },
    })
    const head = [
      'No',
      'Tanggal Terakhir',
      'Nama',
      'NIK',
      'Kelurahan',
      'Kunjungan Rumah',
      'Status',
    ]
    const csvRows = all.rows.map((r, i) => [
      i + 1,
      r.tgl ?? '-',
      r.nama,
      r.nik,
      r.kelurahan,
      r.kunjunganRumah,
      r.status,
    ])
    downloadCsv('data-sasaran.csv', head, csvRows)
  }

  return (
    <>
      <PageHeader
        title="Data Sasaran"
        actions={
          <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:w-full max-md:grid-cols-2">
            <Button size="sm" variant="default" onClick={resetCache}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Muat ulang</span>
            </Button>
            <Button size="sm" variant="primary" onClick={exportAllCsv}>
              <Download size={15} aria-hidden="true" />
              <span>Unduh CSV</span>
            </Button>
          </div>
        }
      />

      {/* Satu baris filter langsung di atas daftar supaya baris pertama warga
          langsung terlihat di paruh atas layar HP */}
      <div
        className="mt-6 flex flex-wrap items-center gap-2.5 max-md:grid max-md:grid-cols-2"
        data-tour="sasaran-filter"
      >
        <Input
          value={queryDraft}
          onChange={(e) => setQueryDraft(e.target.value)}
          placeholder="Cari nama atau NIK..."
          aria-label="Cari sasaran"
          className="max-w-72 flex-1 max-md:col-span-2 max-md:max-w-none"
        />
        <Select
          value={status}
          onChange={(e) => setFilter({ status: e.target.value })}
          aria-label="Filter status"
          className="max-w-44 max-md:max-w-none"
        >
          <option value="all">Semua status</option>
          <option>Sudah</option>
          <option>Belum</option>
        </Select>
        <KelurahanSelect
          value={kel}
          onChange={(k) => setFilter({ kel: k })}
          className="max-w-48 max-md:max-w-none"
        />
        {adaFilter ? (
          <Button
            size="sm"
            variant="default"
            onClick={reset}
            className="max-md:col-span-2"
          >
            Reset filter
          </Button>
        ) : null}
        <span className="num ml-auto text-sm font-medium text-muted max-md:col-span-2 max-md:ml-0">
          {formatAngka(total)} warga
        </span>
      </div>

      {error && rows.length === 0 ? (
        <div className="mt-5 rounded-[8px] border border-danger-border bg-danger-soft p-5 text-center text-sm text-danger">
          {error}
        </div>
      ) : loading ? (
        <div className="mt-5 rounded-[8px] border border-line bg-surface p-8 text-center text-sm text-muted">
          Memuat data warga...
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-5 rounded-[8px] border border-dashed border-control bg-surface p-8 text-center text-sm text-muted">
          Tidak ada warga yang cocok dengan pencarian ini.
        </div>
      ) : (
        <DataTable
          columns={[
            { key: 'sasaran', label: 'Nama warga' },
            { key: 'wilayah', label: 'Kelurahan' },
            { key: 'kunjunganRumah', label: 'Kunjungan', align: 'right' },
            { key: 'status', label: 'Status' },
            { key: 'tgl', label: 'Terakhir dikunjungi', sortable: true },
            { key: 'aksi', label: '', align: 'right' },
          ]}
          rows={rows}
          renderRow={(row) => {
            const nama = row.nama.trim() || 'Tanpa nama'
            const namaKel = formatNamaWilayah(row.kelurahan)
            return (
              <Tr key={row.rawId}>
                <Td>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to="/sasaran/$ref"
                      params={{ ref: row.ref }}
                      className="text-sm font-semibold text-[var(--color-accent-ink)] hover:underline"
                    >
                      {nama}
                    </Link>
                    {row.needsUpdate ? <TandaPerluUpdate /> : null}
                  </div>
                  <div className="num mt-0.5 text-xs text-muted">
                    NIK {row.nik}
                  </div>
                </Td>
                <Td className="font-medium text-ink">Kel. {namaKel}</Td>
                <Td className="num text-right text-ink">
                  {formatAngka(row.kunjunganRumah)}×
                </Td>
                <Td>
                  <StatusBadge value={row.status} />
                </Td>
                <Td className="num whitespace-nowrap text-muted">
                  {row.tgl ? fmtDate(row.tgl) : '-'}
                </Td>
                <Td className="text-right">
                  <Link
                    to="/sasaran/$ref"
                    params={{ ref: row.ref }}
                    className="inline-flex min-h-9 items-center rounded-[6px] border border-control bg-surface px-3 text-sm font-medium text-ink transition-colors duration-180 hover:border-accent hover:text-[var(--color-accent-ink)]"
                  >
                    Detail
                  </Link>
                </Td>
              </Tr>
            )
          }}
          renderMobileRow={(row) => {
            const nama = row.nama.trim() || 'Tanpa nama'
            const namaKel = formatNamaWilayah(row.kelurahan)
            return (
              <MobileRow key={row.rawId}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to="/sasaran/$ref"
                      params={{ ref: row.ref }}
                      className="text-sm font-semibold text-[var(--color-accent-ink)] hover:underline"
                    >
                      {nama}
                    </Link>
                    <div className="num mt-0.5 text-xs text-muted">
                      NIK {row.nik}
                    </div>
                  </div>
                  <StatusBadge value={row.status} />
                </div>
                {row.needsUpdate ? (
                  <div className="mt-1.5">
                    <TandaPerluUpdate />
                  </div>
                ) : null}
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="num text-xs text-muted">
                    Kel. {namaKel} · {formatAngka(row.kunjunganRumah)}×{' '}
                    {row.tgl ? `· ${fmtDate(row.tgl)}` : ''}
                  </span>
                  <Link
                    to="/sasaran/$ref"
                    params={{ ref: row.ref }}
                    className="inline-flex min-h-10 shrink-0 items-center rounded-[6px] border border-control bg-surface px-3.5 text-sm font-semibold text-ink transition-colors duration-180 hover:border-accent hover:text-[var(--color-accent-ink)]"
                  >
                    Detail
                  </Link>
                </div>
              </MobileRow>
            )
          }}
          info={`Hal. ${page} · ${formatAngka((page - 1) * PAGE_SIZE + 1)}-${formatAngka(Math.min(page * PAGE_SIZE, total))} dari ${formatAngka(total)}`}
          page={page}
          canPrev={page > 1}
          canNext={page < maxPage}
          onPrev={() => setFilter({ page: page - 1 })}
          onNext={() => setFilter({ page: page + 1 })}
        />
      )}
    </>
  )
}
