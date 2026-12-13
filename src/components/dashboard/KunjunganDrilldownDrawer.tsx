import { useEffect, useState } from 'react'
import { Download, Search, X } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useOverlayClose } from '@/hooks/use-overlay-close'
import { getKunjunganRumahDashboardPage } from '@/lib/api/server-fns'
import { cachedKunjunganRumahDashboardPage } from '@/lib/kunjungan-rumah/dashboard-cache'
import type {
  KunjunganRumahDashboardKategori,
  KunjunganRumahDashboardStatus,
} from '@/lib/kunjungan-rumah/dashboard'
import type { KunjunganRumahRecord } from '@/lib/kunjungan-rumah/types'
import { downloadCsv, formatAngka } from '@/lib/utils'

interface Props {
  month: string
  onClose: () => void
}

const PAGE_SIZE = 10
const PAGE_CATEGORIES: Array<{
  value: KunjunganRumahDashboardKategori
  label: string
}> = [
  { value: 'all', label: 'Semua kategori' },
  { value: 'balita', label: 'Balita' },
  { value: 'ibu-hamil', label: 'Ibu hamil' },
  { value: 'lansia', label: 'Lansia' },
]

function monthLabel(month: string) {
  const year = Number(month.slice(0, 4))
  const monthNumber = Number(month.slice(5, 7))
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  })
}

function categoryLabel(record: KunjunganRumahRecord) {
  const keys = [...new Set(record.penilaian.map((item) => item.sasaran))]
  return keys.length ? keys.join(', ') : '—'
}

function hasRisk(record: KunjunganRumahRecord) {
  return record.masalah.some((item) => item.masalah || item.tindakLanjut)
}

function statusLabel(record: KunjunganRumahRecord) {
  if (record.masalah.some((item) => item.tindakLanjut))
    return 'Ada tindak lanjut'
  return hasRisk(record) ? 'Perlu pendampingan' : 'Selesai'
}

export function KunjunganDrilldownDrawer({ month, onClose }: Props) {
  useOverlayClose(true, onClose)
  const [records, setRecords] = useState<KunjunganRumahRecord[]>([])
  const [summary, setSummary] = useState({
    total: 0,
    flagged: 0,
    followedUp: 0,
  })
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] =
    useState<KunjunganRumahDashboardKategori>('all')
  const [risk, setRisk] = useState<KunjunganRumahDashboardStatus>('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    let aktif = true
    setLoading(true)
    setError(null)
    const input = { month, page, search, category, status: risk }
    void cachedKunjunganRumahDashboardPage(input, () =>
      getKunjunganRumahDashboardPage({ data: input }),
    )
      .then((result) => {
        if (!aktif) return
        setRecords(result.records)
        setSummary(result.summary)
        setTotal(result.total)
      })
      .catch((err: unknown) => {
        if (!aktif) return
        setRecords([])
        setTotal(0)
        setError(
          err instanceof Error ? err.message : 'Gagal memuat kunjungan rumah',
        )
      })
      .finally(() => {
        if (aktif) setLoading(false)
      })
    return () => {
      aktif = false
    }
  }, [month, page, search, category, risk])

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const rows = records

  return (
    <div className="fixed inset-0 z-40" role="presentation">
      <button
        type="button"
        aria-label="Tutup detail kunjungan"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Kunjungan rumah ${monthLabel(month)}`}
        className="absolute inset-y-0 right-0 flex w-full max-w-4xl flex-col overflow-hidden border-l border-line bg-surface shadow-[0_12px_32px_rgba(16,23,20,0.16)]"
      >
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-ink-strong">
              Kunjungan Rumah · {monthLabel(month)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-control text-ink hover:bg-surface-2"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-xl border border-line bg-surface-warm max-sm:grid-cols-1 max-sm:divide-x-0 max-sm:divide-y">
            {(
              [
                ['Total kunjungan', summary.total],
                ['Ada masalah', summary.flagged],
                ['Ada tindak lanjut', summary.followedUp],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="p-3.5">
                <div className="text-[13px] font-medium text-muted">
                  {label}
                </div>
                <div className="num mt-1 text-2xl font-semibold text-ink-strong">
                  {formatAngka(value)}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 max-sm:flex-col max-sm:items-stretch">
            <label className="relative min-w-52 flex-1">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder="Cari nama KK atau NIK"
                aria-label="Cari nama KK atau NIK"
                className="min-h-11 w-full rounded-[6px] border border-control bg-surface py-2 pl-10 pr-3.5 text-base text-ink outline-none focus:border-accent md:text-sm"
              />
            </label>
            <select
              value={category}
              onChange={(event) => {
                const selected = PAGE_CATEGORIES.find(
                  (item) => item.value === event.target.value,
                )
                if (selected) setCategory(selected.value)
                setPage(1)
              }}
              aria-label="Filter kategori sasaran"
              className="min-h-11 rounded-[6px] border border-control bg-surface px-3.5 py-2 text-base text-ink md:text-sm"
            >
              {PAGE_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            <select
              value={risk}
              onChange={(event) => {
                const status = event.target.value
                if (
                  status === 'all' ||
                  status === 'sehat' ||
                  status === 'berisiko'
                ) {
                  setRisk(status)
                }
                setPage(1)
              }}
              aria-label="Filter status kesehatan"
              className="min-h-11 rounded-[6px] border border-control bg-surface px-3.5 py-2 text-base text-ink md:text-sm"
            >
              <option value="all">Semua status</option>
              <option value="sehat">Sehat</option>
              <option value="berisiko">Berisiko</option>
            </select>
            <button
              type="button"
              disabled={!records.length}
              onClick={() =>
                downloadCsv(
                  `kunjungan-rumah-${month}.csv`,
                  [
                    'Nama KK',
                    'NIK',
                    'Alamat',
                    'Tanggal',
                    'Posyandu',
                    'Kader',
                    'Kategori',
                    'Status',
                    'Tindak lanjut',
                  ],
                  records.map((record) => [
                    record.info.namaKK,
                    record.info.nik,
                    record.info.alamat,
                    record.info.tglPengumpulan,
                    record.info.posyandu,
                    record.info.petugasNama,
                    categoryLabel(record),
                    statusLabel(record),
                    record.masalah
                      .map((item) => item.tindakLanjut)
                      .filter(Boolean)
                      .join('; '),
                  ]),
                )
              }
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-control bg-surface px-3.5 py-2 text-sm font-semibold text-ink hover:bg-surface-2 disabled:opacity-50"
            >
              <Download size={16} aria-hidden="true" />
              <span>Unduh CSV</span>
            </button>
          </div>

          {error ? <p className="mt-4 text-sm text-danger">{error}</p> : null}
          {loading ? (
            <p className="py-12 text-center text-sm text-muted">
              Memuat data kunjungan…
            </p>
          ) : rows.length ? (
            <div className="mt-4 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-170 text-left text-sm">
                <thead className="border-b border-line bg-surface text-[13px] font-medium text-muted">
                  <tr>
                    {[
                      'Nama KK & Alamat',
                      'Tanggal',
                      'Posyandu & Kader',
                      'Sasaran',
                      'Temuan',
                      '',
                    ].map((head) => (
                      <th key={head} className="px-3.5 py-3">
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-2">
                  {rows.map((record) => (
                    <tr key={record.id} className="align-top">
                      <td className="px-3.5 py-3">
                        <div className="font-semibold text-ink-strong">
                          {record.info.namaKK || 'Tanpa nama'}
                        </div>
                        <div className="mt-0.5 text-[13px] text-muted">
                          {record.info.alamat || '—'}
                        </div>
                        {record.info.nik ? (
                          <div className="text-[13px] text-muted">
                            NIK {record.info.nik}
                          </div>
                        ) : null}
                      </td>
                      <td className="num whitespace-nowrap px-3.5 py-3 text-ink">
                        {record.info.tglPengumpulan || '—'}
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="text-ink">
                          {record.info.posyandu || '—'}
                        </div>
                        <div className="mt-0.5 text-[13px] text-muted">
                          {record.info.petugasNama || '—'}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-ink">
                        {categoryLabel(record)}
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="font-medium text-ink-strong">
                          {statusLabel(record)}
                        </div>
                        {record.masalah.map((item) => (
                          <div
                            key={item.id}
                            className="mt-0.5 text-[13px] text-muted"
                          >
                            {item.masalah || item.tindakLanjut}
                          </div>
                        ))}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <Link
                          to="/kunjungan-rumah/$id"
                          params={{ id: record.id }}
                          className="font-semibold text-accent hover:underline"
                        >
                          Buka
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-muted">
              {summary.total
                ? 'Tidak ada kunjungan yang cocok dengan filter.'
                : `Belum ada kunjungan pada ${monthLabel(month)}.`}
            </p>
          )}

          {!loading && total > PAGE_SIZE ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
              <span className="num">
                Halaman {page} dari {pageCount} ({formatAngka(total)} kunjungan)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="min-h-10 cursor-pointer rounded-lg border border-control px-3.5 font-medium text-ink disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={page === pageCount}
                  onClick={() => setPage((current) => current + 1)}
                  className="min-h-10 cursor-pointer rounded-lg border border-control px-3.5 font-medium text-ink disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  )
}
