import {
  Fragment,
  useCallback,
  useMemo,
  useState,
  useEffect,
  useRef,
} from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { createFileRoute } from '@tanstack/react-router'
import { Skeleton } from '@mantine/core'
import {
  getAnggotaSubmit,
  getFormAdaSubmit,
  getJumlahWargaTerdata,
  getLaporanKunjunganRumah,
  getLaporanPrioritas,
  getRiwayatSubmit,
  listKegiatan,
} from '@/lib/api/server-fns'
import type { KegiatanRecord } from '@/hooks/survey/use-kegiatan'
import {
  JENIS_KEGIATAN,
  KELS,
  KODE_FORM_BAWAAN,
  PAGE_SIZE,
} from '@/lib/constants'
import { useFasilitas } from '@/hooks/faskes/use-fasilitas'
import {
  cn,
  downloadCsv,
  fmtDate,
  formatAngka,
  formatNamaWilayah,
  pctOf,
} from '@/lib/utils'
import { useToast } from '@/providers/toast'
import { AppShell } from '@/components/layout'
import { DataTable } from '@/components/shared'
import { MobileRow, Td, Tr } from '@/components/shared/DataTable'
import {
  DateRange,
  KelurahanSelect,
  PageHeader,
  SectionCard,
  StatCard,
  Input,
  Select,
  StatusBadge,
  Tab,
} from '@/components/ui'
import { requireAuth } from '@/lib/auth/auth'
import { DataSasaranSection } from '@/components/laporan/DataSasaranSection'
import type { FilterSasaran } from '@/components/laporan/DataSasaranSection'
import { PrioritasSection } from '@/components/laporan/PrioritasSection'
import { RiwayatSubmitSection } from '@/components/laporan/RiwayatSubmitSection'
import { AnggotaSubmitDetail } from '@/components/laporan/AnggotaSubmitDetail'
import type { AnggotaRingkas } from '@/lib/laporan/anggota-submit'
import { KelStatsGrid } from '@/components/laporan/KelStatsGrid'
import { KopSection } from '@/components/laporan/KopSection'
import { KopSurat } from '@/components/laporan/KopSurat'
import { KopTable } from '@/components/laporan/KopTable'
import { paginate } from '@/lib/laporan/report-shared'
import { cetakElemen } from '@/lib/laporan/cetak'

type TabLaporan = 'kunjungan' | 'kegiatan' | 'riwayat' | 'sasaran' | 'prioritas'

interface SearchLaporan {
  period?: string
  section?: string
  q?: string
  status?: string
  kel?: string
  page?: number
}

function opsiSearch(search: Record<string, unknown>): SearchLaporan {
  const period =
    typeof search.period === 'string' && search.period.trim()
      ? search.period
      : undefined
  const section =
    typeof search.section === 'string' && search.section.trim()
      ? search.section
      : undefined
  const q =
    typeof search.q === 'string' && search.q.trim() ? search.q : undefined
  const status =
    typeof search.status === 'string' && search.status.trim()
      ? search.status
      : undefined
  const kel =
    typeof search.kel === 'string' && search.kel.trim() ? search.kel : undefined
  const pageNum =
    typeof search.page === 'number'
      ? search.page
      : typeof search.page === 'string'
        ? Number(search.page)
        : NaN
  const page = Number.isInteger(pageNum) && pageNum > 0 ? pageNum : undefined
  return { period, section, q, status, kel, page }
}

export const Route = createFileRoute('/laporan')({
  beforeLoad: requireAuth,
  validateSearch: (search: Record<string, unknown>) => opsiSearch(search),
  loader: async () => {
    const [
      kunjunganRumah,
      kegiatan,
      riwayatSubmit,
      formAdaSubmit,
      wargaTerdata,
      prioritasKelurahan,
    ] = await Promise.all([
      getLaporanKunjunganRumah(),
      listKegiatan(),
      getRiwayatSubmit({ data: {} }),
      getFormAdaSubmit(),
      getJumlahWargaTerdata(),
      getLaporanPrioritas(),
    ])
    return {
      kunjunganRumah,
      kegiatan,
      riwayatSubmit,
      formAdaSubmit,
      wargaTerdata,
      prioritasKelurahan,
    }
  },
  pendingComponent: LaporanPending,
  component: Laporan,
})

function LaporanPending() {
  return (
    <AppShell>
      <PageHeader title="Laporan" />
      <Skeleton height={44} mt={20} radius="sm" />
      <Skeleton height={104} mt={20} radius="md" />
      <Skeleton height={260} mt={20} radius="md" />
    </AppShell>
  )
}

function Laporan() {
  const {
    kunjunganRumah: rows,
    kegiatan: kegiatanRaw,
    riwayatSubmit,
    formAdaSubmit,
    wargaTerdata,
    prioritasKelurahan,
  } = Route.useLoaderData()
  const kegiatanRows = kegiatanRaw as unknown as KegiatanRecord[]
  const { opsi: fasilitas } = useFasilitas()
  const opsiPosyandu = [
    ...new Set([
      ...fasilitas.filter((f) => f.tipe === 'Posyandu').map((f) => f.nama),
      ...kegiatanRows.map((r) => r.posy).filter(Boolean),
    ]),
  ]
  const toast = useToast()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const period = search.period ?? ''
  const section = search.section ?? ''

  const hasPeriod = period !== ''
  const tahunIni = new Date().getFullYear()
  const defaultDari = `${tahunIni}-01-01`
  const defaultSampai = `${tahunIni}-12-31`
  const [tahun, bulan] = period.split('-').map(Number)
  const periodDari =
    hasPeriod && tahun && bulan
      ? `${tahun}-${bulan.toString().padStart(2, '0')}-01`
      : defaultDari
  const periodSampai =
    hasPeriod && tahun && bulan
      ? (() => {
          const lastDay = new Date(tahun, bulan, 0).getDate()
          return `${tahun}-${bulan.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`
        })()
      : defaultSampai

  const tabDariSection = (nilai: string): TabLaporan =>
    nilai === 'kegiatan'
      ? 'kegiatan'
      : nilai === 'riwayat'
        ? 'riwayat'
        : nilai === 'sasaran'
          ? 'sasaran'
          : nilai === 'prioritas'
            ? 'prioritas'
            : 'kunjungan'
  const [activeTab, setActiveTab] = useState<TabLaporan>(() =>
    tabDariSection(section),
  )

  useEffect(() => {
    if (section) setActiveTab(tabDariSection(section))
  }, [section])

  const pilihTab = (tab: TabLaporan) => {
    setActiveTab(tab)
    void navigate({
      search: (prev) => ({
        ...prev,
        section: tab === 'kunjungan' ? undefined : tab,
      }),
      replace: true,
    })
  }

  const sasaranQ = search.q ?? ''
  const sasaranStatus = search.status ?? 'all'
  const sasaranKel = search.kel ?? 'all'
  const sasaranPage = search.page ?? 1

  const ubahFilterSasaran = useCallback(
    (patch: Partial<FilterSasaran>) => {
      const ubahFilter =
        patch.q !== undefined ||
        patch.status !== undefined ||
        patch.kel !== undefined
      const nextQ = patch.q ?? sasaranQ
      const nextStatus = patch.status ?? sasaranStatus
      const nextKel = patch.kel ?? sasaranKel
      const nextPage = ubahFilter ? 1 : (patch.page ?? sasaranPage)
      void navigate({
        search: (prev) => ({
          ...prev,
          section: 'sasaran',
          q: nextQ || undefined,
          status: nextStatus === 'all' ? undefined : nextStatus,
          kel: nextKel === 'all' ? undefined : nextKel,
          page: nextPage > 1 ? nextPage : undefined,
        }),
        replace: true,
      })
    },
    [navigate, sasaranQ, sasaranStatus, sasaranKel, sasaranPage],
  )

  const [dari, setDari] = useState(periodDari)
  const [sampai, setSampai] = useState(periodSampai)
  const [kel, setKel] = useState('all')

  const [cari, setCari] = useState('')
  const [page, setPage] = useState(1)
  const [judul, setJudul] = useState(
    'Laporan Kunjungan Rumah PWS · Kota Pasuruan',
  )

  const [bukaId, setBukaId] = useState<string | null>(null)
  const [anggotaCache, setAnggotaCache] = useState<
    Record<string, AnggotaRingkas[]>
  >({})
  const [memuatId, setMemuatId] = useState<string | null>(null)
  const [galatId, setGalatId] = useState<string | null>(null)

  const [gJenis, setGJenis] = useState('all')
  const [gPosy, setGPosy] = useState('all')
  const [gCari, setGCari] = useState('')
  const [gPage, setGPage] = useState(1)
  const [gJudul, setGJudul] = useState(
    'Laporan Kegiatan Pemberdayaan · Kota Pasuruan',
  )

  const [ttdNama, setTtdNama] = useState('')
  const [ttdJabatan, setTtdJabatan] = useState('')

  const kopIsianRef = useRef<HTMLDivElement>(null)
  const kopKegiatanRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (hasPeriod) {
      setDari(periodDari)
      setSampai(periodSampai)
    }
  }, [period, periodDari, periodSampai])

  // Kunjungan Rumah
  const filtered = useMemo(() => {
    return rows.filter(
      (r) =>
        r.tanggal >= dari &&
        r.tanggal <= sampai &&
        (kel === 'all' || r.kelurahan === kel) &&
        r.formKode === KODE_FORM_BAWAAN.kunjunganRumah &&
        (!cari ||
          r.nama.toLowerCase().includes(cari.toLowerCase()) ||
          (r.nik ?? '').includes(cari) ||
          (r.nikKk ?? '').includes(cari) ||
          r.formNama.toLowerCase().includes(cari.toLowerCase())),
    )
  }, [rows, dari, sampai, kel, cari])

  const namaFormFilter = 'Form Kunjungan Rumah'
  const normalisasiKelurahan = (nilai: string) =>
    nilai.trim().toLocaleLowerCase('id-ID')
  const kelStats = KELS.map((k) => {
    const sub = filtered.filter(
      (r) => normalisasiKelurahan(r.kelurahan) === normalisasiKelurahan(k),
    )
    return {
      kel: k,
      n: sub.length,
      pct: pctOf(sub.length, filtered.length),
    }
  })

  const { maxPage, pageClamped, pageRows, info } = paginate(
    filtered,
    page,
    PAGE_SIZE,
  )
  const kopRows = filtered.slice(0, 60)

  useEffect(() => {
    setBukaId(null)
  }, [dari, sampai, kel, cari, page])

  const muatAnggota = async (surveyId: string) => {
    setMemuatId(surveyId)
    setGalatId(null)
    try {
      const hasil = await getAnggotaSubmit({ data: { surveyId } })
      setAnggotaCache((cache) => ({ ...cache, [surveyId]: hasil }))
    } catch {
      setGalatId(surveyId)
    } finally {
      setMemuatId((id) => (id === surveyId ? null : id))
    }
  }

  const bukaAnggota = (surveyId: string) => {
    if (bukaId === surveyId) {
      setBukaId(null)
      return
    }
    setBukaId(surveyId)
    if (!anggotaCache[surveyId]) void muatAnggota(surveyId)
  }

  const downloadCsvKunjunganRumah = () => {
    const head = [
      'No',
      'Tanggal',
      'Form',
      'Nama',
      'NIK',
      'Kelurahan',
      'Petugas',
    ]
    const csvRows = filtered.map((r, i) => [
      i + 1,
      r.tanggal,
      r.formNama,
      r.nama,
      r.nikKk ?? r.nik ?? '—',
      r.kelurahan,
      r.petugas,
    ])
    downloadCsv('laporan-kunjungan-rumah.csv', head, csvRows)
    toast('File CSV diunduh.')
  }

  const copySummary = () => {
    const text = [
      `Laporan Kunjungan Rumah PWS — Kota Pasuruan`,
      `Periode ${fmtDate(dari)} – ${fmtDate(sampai)}`,
      `Total ${filtered.length} kunjungan · ${wargaTerdata} warga`,
      `${kelStats.map((s) => `Kel. ${s.kel}: ${s.n}`).join(' · ')}`,
    ].join('\n')
    navigator.clipboard
      .writeText(text)
      .then(() => toast('Ringkasan disalin.'))
      .catch(() => toast('Gagal menyalin ringkasan.'))
  }

  // Kegiatan Pemberdayaan
  const filteredKegiatan = useMemo(() => {
    return kegiatanRows.filter(
      (r) =>
        r.tgl >= dari &&
        r.tgl <= sampai &&
        (kel === 'all' || r.kel === kel) &&
        (gJenis === 'all' || r.jenis === gJenis) &&
        (gPosy === 'all' || r.posy === gPosy) &&
        (!gCari ||
          r.nama.toLowerCase().includes(gCari.toLowerCase()) ||
          r.petugas.toLowerCase().includes(gCari.toLowerCase()) ||
          r.lokasi.toLowerCase().includes(gCari.toLowerCase())),
    )
  }, [kegiatanRows, dari, sampai, kel, gJenis, gPosy, gCari])

  const totalKegiatan = filteredKegiatan.length
  const totalPeserta = filteredKegiatan.reduce((a, r) => a + r.total, 0)
  const totalHadir = filteredKegiatan.reduce((a, r) => a + r.hadir, 0)
  const pctHadir = pctOf(totalHadir, totalPeserta)
  const gKelStats = KELS.map((k) => {
    const sub = filteredKegiatan.filter((r) => r.kel === k)
    return {
      kel: k,
      n: sub.length,
      pct: pctOf(sub.length, totalKegiatan),
    }
  })
  const gJenisStats = JENIS_KEGIATAN.map((j) => {
    const sub = filteredKegiatan.filter((r) => r.jenis === j)
    return {
      jenis: j,
      n: sub.length,
      pct: pctOf(sub.length, totalKegiatan),
    }
  })
  const {
    maxPage: gMaxPage,
    pageClamped: gPageClamped,
    pageRows: gPageRows,
    info: gInfo,
  } = paginate(filteredKegiatan, gPage, PAGE_SIZE)
  const gKopRows = filteredKegiatan.slice(0, 60)

  const downloadKegiatanCsv = () => {
    const head = [
      'No',
      'Tanggal',
      'Jam',
      'Nama',
      'Jenis',
      'Kelurahan',
      'Posyandu',
      'Lokasi',
      'Petugas',
      'Target',
      'Hadir',
      'Total',
      'Foto',
      'Deskripsi',
    ]
    const csvRows = filteredKegiatan.map((r, i) => [
      i + 1,
      r.tgl,
      r.jam,
      r.nama,
      r.jenis,
      r.kel,
      r.posy,
      r.lokasi,
      r.petugas,
      r.target,
      r.hadir,
      r.total,
      r.foto,
      r.deskripsi,
    ])
    downloadCsv('laporan-kegiatan.csv', head, csvRows)
    toast('File CSV kegiatan diunduh.')
  }

  const copyKegiatanSummary = () => {
    const text = [
      `Laporan Kegiatan Pemberdayaan · Kota Pasuruan`,
      `Periode ${fmtDate(dari)} s.d. ${fmtDate(sampai)}`,
      `Total ${totalKegiatan} kegiatan · ${totalHadir}/${totalPeserta} hadir (${pctHadir}%)`,
      `${gKelStats.map((s) => `Kel. ${s.kel}: ${s.n}`).join(' · ')}`,
    ].join('\n')
    navigator.clipboard
      .writeText(text)
      .then(() => toast('Ringkasan kegiatan disalin.'))
      .catch(() => toast('Gagal menyalin ringkasan.'))
  }

  return (
    <AppShell>
      <PageHeader title="Laporan" />

      {/* Tab datar bergaris bawah: ringkas supaya seluruh tab tampil penuh di layar HP */}
      <div
        role="tablist"
        aria-label="Jenis laporan"
        className="no-print mt-4 flex gap-1 overflow-x-auto border-b border-line"
      >
        <Tab
          role="tab"
          aria-selected={activeTab === 'kunjungan'}
          active={activeTab === 'kunjungan'}
          onClick={() => pilihTab('kunjungan')}
        >
          Kunjungan
        </Tab>
        <Tab
          role="tab"
          aria-selected={activeTab === 'kegiatan'}
          active={activeTab === 'kegiatan'}
          onClick={() => pilihTab('kegiatan')}
        >
          Kegiatan
        </Tab>
        <Tab
          role="tab"
          aria-selected={activeTab === 'riwayat'}
          active={activeTab === 'riwayat'}
          onClick={() => pilihTab('riwayat')}
        >
          Riwayat
        </Tab>
        <Tab
          role="tab"
          aria-selected={activeTab === 'sasaran'}
          active={activeTab === 'sasaran'}
          onClick={() => pilihTab('sasaran')}
        >
          Data Sasaran
        </Tab>
        <Tab
          role="tab"
          aria-selected={activeTab === 'prioritas'}
          active={activeTab === 'prioritas'}
          onClick={() => pilihTab('prioritas')}
        >
          Prioritas
        </Tab>
      </div>

      {/* Filter umum langsung di bawah tab untuk Kunjungan & Kegiatan */}
      {activeTab === 'kunjungan' || activeTab === 'kegiatan' ? (
        <div
          className="no-print mt-4 flex flex-wrap items-center gap-2.5 max-md:grid max-md:grid-cols-2"
          data-tour="laporan-filter"
        >
          <DateRange
            dari={dari}
            sampai={sampai}
            onDari={setDari}
            onSampai={setSampai}
          />
          <KelurahanSelect
            value={kel}
            onChange={setKel}
            className="max-w-48 max-md:col-span-2 max-md:max-w-none"
          />
          {activeTab === 'kunjungan' ? (
            <Input
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama atau NIK..."
              aria-label="Cari nama atau NIK"
              className="max-w-60 max-md:col-span-2 max-md:max-w-none"
            />
          ) : (
            <>
              <Select
                value={gJenis}
                onChange={(e) => setGJenis(e.target.value)}
                aria-label="Filter jenis kegiatan"
                className="max-w-44 max-md:max-w-none"
              >
                <option value="all">Semua jenis</option>
                {JENIS_KEGIATAN.map((j) => (
                  <option key={j}>{j}</option>
                ))}
              </Select>
              <Select
                value={gPosy}
                onChange={(e) => setGPosy(e.target.value)}
                aria-label="Filter posyandu"
                className="max-w-44 max-md:max-w-none"
              >
                <option value="all">Semua posyandu</option>
                {opsiPosyandu.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
              <Input
                value={gCari}
                onChange={(e) => setGCari(e.target.value)}
                placeholder="Cari kegiatan atau lokasi..."
                aria-label="Cari kegiatan"
                className="max-w-56 max-md:col-span-2 max-md:max-w-none"
              />
            </>
          )}
        </div>
      ) : null}

      {/* TAB 1: KUNJUNGAN RUMAH */}
      {activeTab === 'kunjungan' ? (
        <>
          <div className="no-print mt-5 grid grid-cols-3 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-md:grid-cols-2 max-md:divide-x-0">
            <StatCard
              flush
              caption="Total kunjungan"
              value={filtered.length}
              className="max-md:border-b max-md:border-r max-md:border-line"
            />
            <StatCard
              flush
              caption="Warga terdata"
              value={wargaTerdata}
              className="max-md:border-b max-md:border-line"
            />
            <StatCard
              flush
              caption="Kelurahan tercakup"
              value={kelStats.filter((s) => s.n > 0).length}
              className="max-md:col-span-2"
            />
          </div>

          <div className="no-print">
            <KelStatsGrid stats={kelStats} unit="kunjungan" />
          </div>

          <SectionCard
            className="no-print"
            title="Daftar Kunjungan"
            actions={
              <span className="num text-sm font-medium text-muted">
                {formatAngka(filtered.length)} catatan
              </span>
            }
          >
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">
                Belum ada kunjungan pada periode ini.
              </p>
            ) : (
              <DataTable
                flat
                columns={[
                  { key: 'no', label: 'No', align: 'right' },
                  { key: 'tgl', label: 'Tanggal' },
                  { key: 'nama', label: 'Warga' },
                  { key: 'wilayah', label: 'Kelurahan' },
                  { key: 'petugas', label: 'Petugas' },
                  { key: 'status', label: 'Status' },
                ]}
                rows={pageRows}
                renderRow={(r, i) => {
                  const bisaBuka =
                    r.formKode === KODE_FORM_BAWAAN.kunjunganRumah
                  const buka = bukaId === r.id
                  return (
                    <Fragment key={r.id}>
                      <Tr
                        hover={bisaBuka}
                        className={cn(bisaBuka && 'cursor-pointer')}
                        onClick={bisaBuka ? () => bukaAnggota(r.id) : undefined}
                        onKeyDown={
                          bisaBuka
                            ? (e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  bukaAnggota(r.id)
                                }
                              }
                            : undefined
                        }
                        tabIndex={bisaBuka ? 0 : undefined}
                        aria-expanded={bisaBuka ? buka : undefined}
                      >
                        <Td className="num text-right">
                          <span className="inline-flex items-center justify-end gap-1.5">
                            {bisaBuka ? (
                              buka ? (
                                <ChevronDown size={15} aria-hidden="true" />
                              ) : (
                                <ChevronRight size={15} aria-hidden="true" />
                              )
                            ) : null}
                            {(pageClamped - 1) * PAGE_SIZE + i + 1}
                          </span>
                        </Td>
                        <Td className="num whitespace-nowrap">
                          {fmtDate(r.tanggal)}
                        </Td>
                        <Td>
                          <div className="font-medium text-ink-strong">
                            {r.nama || 'Tanpa warga'}
                          </div>
                          {(r.nikKk ?? r.nik) ? (
                            <div className="num mt-0.5 text-xs text-muted">
                              NIK {r.nikKk ?? r.nik}
                            </div>
                          ) : null}
                        </Td>
                        <Td className="whitespace-nowrap">
                          Kel. {formatNamaWilayah(r.kelurahan)}
                        </Td>
                        <Td className="text-muted">{r.petugas}</Td>
                        <Td>
                          <StatusBadge value="Selesai" />
                        </Td>
                      </Tr>
                      {buka ? (
                        <Tr hover={false} className="bg-surface-warm">
                          <Td colSpan={6} className="px-4 py-3.5">
                            <AnggotaSubmitDetail
                              anggota={anggotaCache[r.id]}
                              memuat={memuatId === r.id}
                              galat={galatId === r.id}
                              onCoba={() => void muatAnggota(r.id)}
                            />
                          </Td>
                        </Tr>
                      ) : null}
                    </Fragment>
                  )
                }}
                renderMobileRow={(r) => {
                  const bisaBuka =
                    r.formKode === KODE_FORM_BAWAAN.kunjunganRumah
                  const buka = bukaId === r.id
                  return (
                    <MobileRow
                      key={r.id}
                      className={cn(bisaBuka && 'cursor-pointer')}
                      onClick={bisaBuka ? () => bukaAnggota(r.id) : undefined}
                      onKeyDown={
                        bisaBuka
                          ? (e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                bukaAnggota(r.id)
                              }
                            }
                          : undefined
                      }
                      tabIndex={bisaBuka ? 0 : undefined}
                      aria-expanded={bisaBuka ? buka : undefined}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-ink-strong">
                            {r.nama || r.formNama}
                          </div>
                          <div className="num mt-0.5 text-xs text-muted">
                            {fmtDate(r.tanggal)} · {r.petugas}
                            {r.kelurahan !== '—'
                              ? ` · Kel. ${formatNamaWilayah(r.kelurahan)}`
                              : ''}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <StatusBadge value="Selesai" />
                          {bisaBuka ? (
                            buka ? (
                              <ChevronDown size={16} aria-hidden="true" />
                            ) : (
                              <ChevronRight size={16} aria-hidden="true" />
                            )
                          ) : null}
                        </div>
                      </div>
                      {buka ? (
                        <div
                          className="mt-3 border-t border-line-2 pt-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <AnggotaSubmitDetail
                            anggota={anggotaCache[r.id]}
                            memuat={memuatId === r.id}
                            galat={galatId === r.id}
                            onCoba={() => void muatAnggota(r.id)}
                          />
                        </div>
                      ) : null}
                    </MobileRow>
                  )
                }}
                info={info}
                page={pageClamped}
                canPrev={pageClamped > 1}
                canNext={pageClamped < maxPage}
                onPrev={() => setPage((p) => Math.max(1, p - 1))}
                onNext={() => setPage((p) => Math.min(maxPage, p + 1))}
              />
            )}
          </SectionCard>

          <KopSection
            title="Cetak & Unduh Laporan"
            judul={judul}
            setJudul={setJudul}
            judulLabel="Judul laporan"
            ttdNama={ttdNama}
            setTtdNama={setTtdNama}
            ttdJabatan={ttdJabatan}
            setTtdJabatan={setTtdJabatan}
            countText={`${formatAngka(filtered.length)} baris (maks. 60 ditampilkan pada kop cetak)`}
            onDownloadCsv={downloadCsvKunjunganRumah}
            onCopySummary={copySummary}
            onCetak={() => cetakElemen(kopIsianRef.current)}
          />

          <div ref={kopIsianRef}>
            <KopSurat
              judul={judul}
              subtitle={`Periode ${fmtDate(dari)} s.d. ${fmtDate(sampai)} · ${namaFormFilter} · ${formatAngka(filtered.length)} kunjungan`}
              ttdNama={ttdNama}
              ttdJabatan={ttdJabatan}
            >
              <KopTable
                headers={[
                  'No',
                  'Tanggal',
                  'Warga',
                  'Kelurahan',
                  'Petugas',
                  'Status',
                ]}
                colSpan={6}
                emptyMessage="Belum ada data pada periode ini."
                rows={kopRows}
                renderRow={(r, i) => (
                  <tr
                    key={r.id}
                    className="border-b border-line-2 last:border-none"
                  >
                    <td className="num px-3 py-2 text-right">{i + 1}</td>
                    <td className="num whitespace-nowrap px-3 py-2">
                      {fmtDate(r.tanggal)}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium text-ink-strong">
                        {r.nama || 'Tanpa warga'}
                      </div>
                      {(r.nikKk ?? r.nik) ? (
                        <div className="text-xs text-muted">
                          NIK {r.nikKk ?? r.nik}
                        </div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      Kel. {formatNamaWilayah(r.kelurahan)}
                    </td>
                    <td className="px-3 py-2 text-muted">{r.petugas}</td>
                    <td className="px-3 py-2">
                      <StatusBadge value="Selesai" />
                    </td>
                  </tr>
                )}
              />
            </KopSurat>
          </div>
        </>
      ) : null}

      {/* TAB 2: KEGIATAN POSYANDU */}
      {activeTab === 'kegiatan' ? (
        <>
          <div className="no-print mt-5 grid grid-cols-4 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-md:grid-cols-2 max-md:divide-x-0">
            <StatCard
              flush
              caption="Total kegiatan"
              value={totalKegiatan}
              className="max-md:border-b max-md:border-r max-md:border-line"
            />
            <StatCard
              flush
              caption="Total peserta"
              value={totalPeserta}
              className="max-md:border-b max-md:border-line"
            />
            <StatCard
              flush
              caption="Peserta hadir"
              value={totalHadir}
              className="max-md:border-r max-md:border-line"
            />
            <StatCard
              flush
              caption="Tingkat kehadiran"
              value={`${pctHadir}%`}
              progress={pctHadir}
            />
          </div>

          <div className="no-print">
            <KelStatsGrid stats={gKelStats} unit="kegiatan" />
            {gJenisStats.some((s) => s.n > 0) ? (
              <p className="num mt-3 text-xs text-muted">
                {gJenisStats
                  .filter((s) => s.n > 0)
                  .map((s) => `${s.jenis}: ${s.n}`)
                  .join(' · ')}
              </p>
            ) : null}
          </div>

          <SectionCard className="no-print" title="Daftar Kegiatan">
            <DataTable
              flat
              columns={[
                { key: 'no', label: 'No', align: 'right' },
                { key: 'tgl', label: 'Tanggal' },
                { key: 'nama', label: 'Kegiatan' },
                { key: 'wilayah', label: 'Lokasi' },
                { key: 'petugas', label: 'Petugas' },
                { key: 'peserta', label: 'Hadir', align: 'right' },
              ]}
              rows={gPageRows}
              emptyMessage="Belum ada kegiatan pada periode ini."
              renderRow={(r, i) => (
                <Tr key={i}>
                  <Td className="num text-right">
                    {(gPageClamped - 1) * PAGE_SIZE + i + 1}
                  </Td>
                  <Td className="num whitespace-nowrap">
                    {fmtDate(r.tgl)}{' '}
                    {r.jam ? <span className="text-muted">{r.jam}</span> : null}
                  </Td>
                  <Td>
                    <div className="font-medium text-ink-strong">{r.nama}</div>
                    <div className="mt-0.5 text-xs text-muted">{r.jenis}</div>
                  </Td>
                  <Td>
                    <div>
                      Kel. {formatNamaWilayah(r.kel)}{' '}
                      {r.posy ? `· ${r.posy}` : ''}
                    </div>
                    <div className="mt-0.5 text-xs text-muted">{r.lokasi}</div>
                  </Td>
                  <Td className="text-muted">{r.petugas}</Td>
                  <Td className="num whitespace-nowrap text-right">
                    <div className="font-medium text-ink-strong">
                      {r.hadir}/{r.total}
                    </div>
                    <div className="text-xs text-muted">{r.foto} foto</div>
                  </Td>
                </Tr>
              )}
              renderMobileRow={(r, i) => (
                <MobileRow key={i}>
                  <div className="text-sm font-semibold text-ink-strong">
                    {r.nama}
                  </div>
                  <div className="num mt-0.5 text-xs text-muted">
                    {r.jenis} · {fmtDate(r.tgl)} {r.jam}
                  </div>
                  <div className="mt-1 text-xs text-muted">
                    Kel. {formatNamaWilayah(r.kel)}{' '}
                    {r.posy ? `· ${r.posy}` : ''} · {r.lokasi}
                  </div>
                  <div className="num mt-1.5 flex items-center justify-between gap-2 text-xs text-muted">
                    <span>{r.petugas}</span>
                    <span>
                      {r.hadir}/{r.total} hadir · {r.foto} foto
                    </span>
                  </div>
                </MobileRow>
              )}
              info={gInfo}
              page={gPageClamped}
              canPrev={gPageClamped > 1}
              canNext={gPageClamped < gMaxPage}
              onPrev={() => setGPage((p) => Math.max(1, p - 1))}
              onNext={() => setGPage((p) => Math.min(gMaxPage, p + 1))}
            />
          </SectionCard>

          <KopSection
            title="Cetak & Unduh Laporan Kegiatan"
            judul={gJudul}
            setJudul={setGJudul}
            judulLabel="Judul laporan kegiatan"
            ttdNama={ttdNama}
            setTtdNama={setTtdNama}
            ttdJabatan={ttdJabatan}
            setTtdJabatan={setTtdJabatan}
            countText={`${formatAngka(filteredKegiatan.length)} kegiatan`}
            csvLabel="Unduh CSV"
            onDownloadCsv={downloadKegiatanCsv}
            onCopySummary={copyKegiatanSummary}
            onCetak={() => cetakElemen(kopKegiatanRef.current)}
          />

          <div ref={kopKegiatanRef}>
            <KopSurat
              judul={gJudul}
              subtitle={`Periode ${fmtDate(dari)} s.d. ${fmtDate(sampai)} · ${filteredKegiatan.length} kegiatan · ${totalHadir}/${totalPeserta} hadir (${pctHadir}%)`}
              ttdNama={ttdNama}
              ttdJabatan={ttdJabatan}
            >
              <KopTable
                headers={[
                  'No',
                  'Tanggal',
                  'Kegiatan',
                  'Lokasi',
                  'Petugas',
                  'Hadir',
                ]}
                colSpan={6}
                emptyMessage="Belum ada kegiatan pada periode ini."
                rows={gKopRows}
                renderRow={(r, i) => (
                  <tr
                    key={i}
                    className="border-b border-line-2 last:border-none"
                  >
                    <td className="num px-3 py-2 text-right">{i + 1}</td>
                    <td className="num whitespace-nowrap px-3 py-2">
                      {fmtDate(r.tgl)} {r.jam ? `· ${r.jam}` : ''}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium text-ink-strong">
                        {r.nama}
                      </div>
                      <div className="text-xs text-muted">{r.jenis}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      Kel. {formatNamaWilayah(r.kel)}{' '}
                      {r.posy ? `· ${r.posy}` : ''} · {r.lokasi}
                    </td>
                    <td className="px-3 py-2 text-muted">{r.petugas}</td>
                    <td className="num whitespace-nowrap px-3 py-2 text-right">
                      {r.hadir}/{r.total}
                    </td>
                  </tr>
                )}
              />
            </KopSurat>
          </div>
        </>
      ) : null}

      {/* TAB 3: RIWAYAT FORMULIR */}
      {activeTab === 'riwayat' ? (
        <RiwayatSubmitSection
          rows={riwayatSubmit}
          formList={formAdaSubmit}
          loading={false}
          error={null}
          defaultDari={dari}
          defaultSampai={sampai}
          defaultKel={kel}
        />
      ) : null}

      {/* TAB 4: DATA SASARAN */}
      {activeTab === 'sasaran' ? (
        <DataSasaranSection
          q={sasaranQ}
          status={sasaranStatus}
          kel={sasaranKel}
          page={sasaranPage}
          onFilterChange={ubahFilterSasaran}
        />
      ) : null}

      {/* TAB 5: PRIORITAS */}
      {activeTab === 'prioritas' ? (
        <PrioritasSection
          data={prioritasKelurahan}
          kel={kel}
          onKelChange={setKel}
        />
      ) : null}
    </AppShell>
  )
}
