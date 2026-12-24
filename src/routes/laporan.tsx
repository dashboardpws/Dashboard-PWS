import { useCallback, useMemo, useState } from 'react'
import { createFileRoute, useRouterState } from '@tanstack/react-router'
import { Skeleton } from '@mantine/core'
import {
  getFormAdaSubmit,
  getLaporanKunjunganData,
  getRiwayatSubmit,
  listKegiatan,
} from '@/lib/api/server-fns'
import type { LaporanKunjunganData } from '@/lib/api/server-fns'
import type { KegiatanRecord } from '@/hooks/survey/use-kegiatan'
import type { BarisRiwayatSubmit } from '@/lib/server/submit.server'
import { JENIS_KEGIATAN, KELS } from '@/lib/constants'
import { useFasilitas } from '@/hooks/faskes/use-fasilitas'
import {
  cn,
  downloadCsv,
  fmtDate,
  formatAngka,
  formatNamaWilayah,
  normalisasiWilayah,
  tanggalIsoValid,
} from '@/lib/utils'
import { useToast } from '@/providers/toast'
import { AppShell } from '@/components/layout'
import { KelurahanSection } from '@/components/shared'
import type { SummaryCardData } from '@/components/shared'
import {
  DateRange,
  KelurahanSelect,
  PageHeader,
  StatCard,
  Input,
  Select,
  StatusBadge,
  Tab,
} from '@/components/ui'
import { requireAuth } from '@/lib/auth/auth'
import { DaftarKunjunganSection } from '@/components/laporan/DaftarKunjunganSection'
import { DataSasaranSection } from '@/components/laporan/DataSasaranSection'
import type { FilterSasaran } from '@/components/laporan/DataSasaranSection'
import { KegiatanLaporanSection } from '@/components/laporan/KegiatanLaporanSection'
import { PrioritasSection } from '@/components/laporan/PrioritasSection'
import { RiwayatSubmitSection } from '@/components/laporan/RiwayatSubmitSection'
import { KopSection } from '@/components/laporan/KopSection'
import { KopSurat } from '@/components/laporan/KopSurat'
import { KopTable } from '@/components/laporan/KopTable'
import { useAuth } from '@/providers/auth'

type TabLaporan = 'kunjungan' | 'kegiatan' | 'riwayat' | 'sasaran'

interface SearchLaporan {
  period?: string
  section?: string
  dari?: string
  sampai?: string
  q?: string
  status?: string
  kel?: string
  page?: number
}

const KUNJUNGAN_KOSONG: LaporanKunjunganData = {
  kunjunganRumah: [],
  cakupanKelurahan: [],
  prioritasKelurahan: [],
}

function opsiSearch(search: Record<string, unknown>): SearchLaporan {
  const period =
    typeof search.period === 'string' && search.period.trim()
      ? search.period.trim()
      : undefined
  const section =
    typeof search.section === 'string' && search.section.trim()
      ? search.section.trim()
      : undefined
  const dari =
    typeof search.dari === 'string' ? tanggalIsoValid(search.dari) : undefined
  const sampai =
    typeof search.sampai === 'string'
      ? tanggalIsoValid(search.sampai)
      : undefined
  const q =
    typeof search.q === 'string' && search.q.trim() ? search.q : undefined
  const status =
    typeof search.status === 'string' && search.status.trim()
      ? search.status
      : undefined
  const kel =
    typeof search.kel === 'string' && search.kel.trim()
      ? search.kel.trim()
      : undefined
  const pageNum =
    typeof search.page === 'number'
      ? search.page
      : typeof search.page === 'string'
        ? Number(search.page)
        : NaN
  const page = Number.isInteger(pageNum) && pageNum > 0 ? pageNum : undefined
  return { period, section, dari, sampai, q, status, kel, page }
}

function rentangDariPeriod(period?: string): { dari: string; sampai: string } {
  const tahunIni = new Date().getFullYear()
  const defaultDari = `${tahunIni}-01-01`
  const defaultSampai = `${tahunIni}-12-31`
  if (!period) return { dari: defaultDari, sampai: defaultSampai }
  const [tahun, bulan] = period.split('-').map(Number)
  if (
    typeof tahun !== 'number' ||
    typeof bulan !== 'number' ||
    !Number.isInteger(tahun) ||
    !Number.isInteger(bulan) ||
    bulan < 1 ||
    bulan > 12
  ) {
    return { dari: defaultDari, sampai: defaultSampai }
  }
  const bulanStr = bulan.toString().padStart(2, '0')
  const lastDay = new Date(tahun, bulan, 0).getDate()
  return {
    dari: `${tahun}-${bulanStr}-01`,
    sampai: `${tahun}-${bulanStr}-${lastDay.toString().padStart(2, '0')}`,
  }
}

function rentangEfektif(deps: {
  period?: string
  dari?: string
  sampai?: string
}): { dari: string; sampai: string } {
  const dasar = rentangDariPeriod(deps.period)
  return {
    dari: deps.dari ?? dasar.dari,
    sampai: deps.sampai ?? dasar.sampai,
  }
}

function tabDariSection(nilai?: string): TabLaporan {
  if (nilai === 'kegiatan') return 'kegiatan'
  if (nilai === 'riwayat') return 'riwayat'
  if (nilai === 'sasaran') return 'sasaran'
  return 'kunjungan'
}

export const Route = createFileRoute('/laporan')({
  beforeLoad: requireAuth,
  validateSearch: (search: Record<string, unknown>) => opsiSearch(search),
  // Hanya muat data tab aktif; rentang tanggal hanya memicu ulang loader saat di tab Kunjungan
  // sehingga perubahan tanggal pada tab Kegiatan (filter klien) tidak memicu query Kunjungan Rumah.
  loaderDeps: ({ search }) => {
    const tab = tabDariSection(search.section)
    return {
      tab,
      period: tab === 'kunjungan' ? search.period : undefined,
      dari: tab === 'kunjungan' ? search.dari : undefined,
      sampai: tab === 'kunjungan' ? search.sampai : undefined,
    }
  },
  loader: async ({ deps }) => {
    if (deps.tab === 'kunjungan') {
      const rentang = rentangEfektif(deps)
      const kunjunganData = await getLaporanKunjunganData({ data: rentang })
      return {
        ...kunjunganData,
        kegiatan: [] as unknown[],
        riwayatSubmit: [] as BarisRiwayatSubmit[],
        formAdaSubmit: [] as Array<{
          formId: number
          nama: string
          jumlahSubmit: number
        }>,
      }
    }
    if (deps.tab === 'kegiatan') {
      const kegiatan = await listKegiatan()
      return {
        ...KUNJUNGAN_KOSONG,
        kegiatan,
        riwayatSubmit: [] as BarisRiwayatSubmit[],
        formAdaSubmit: [] as Array<{
          formId: number
          nama: string
          jumlahSubmit: number
        }>,
      }
    }
    if (deps.tab === 'riwayat') {
      const [riwayatSubmit, formAdaSubmit] = await Promise.all([
        getRiwayatSubmit({ data: {} }),
        getFormAdaSubmit(),
      ])
      return {
        ...KUNJUNGAN_KOSONG,
        kegiatan: [] as unknown[],
        riwayatSubmit,
        formAdaSubmit,
      }
    }
    return {
      ...KUNJUNGAN_KOSONG,
      kegiatan: [] as unknown[],
      riwayatSubmit: [] as BarisRiwayatSubmit[],
      formAdaSubmit: [] as Array<{
        formId: number
        nama: string
        jumlahSubmit: number
      }>,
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
  const { user } = useAuth()
  const {
    kunjunganRumah: rows,
    cakupanKelurahan,
    prioritasKelurahan,
    kegiatan: kegiatanRaw,
    riwayatSubmit,
    formAdaSubmit,
  } = Route.useLoaderData()
  const sedangMemuat = useRouterState({ select: (s) => s.isLoading })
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

  const activeTab = tabDariSection(search.section)
  const { dari, sampai } = rentangEfektif(search)
  const rentangTerbalik = Boolean(dari && sampai && dari > sampai)

  const pilihTab = (tab: TabLaporan) => {
    void navigate({
      search: (prev) => ({
        period: prev.period,
        dari: prev.dari,
        sampai: prev.sampai,
        section: tab === 'kunjungan' ? undefined : tab,
      }),
      replace: true,
    })
  }

  const ubahRentang = (patch: { dari?: string; sampai?: string }) => {
    const dasar = rentangDariPeriod(search.period)
    void navigate({
      search: (prev) => {
        const nextDari =
          patch.dari !== undefined ? patch.dari || undefined : prev.dari
        const nextSampai =
          patch.sampai !== undefined ? patch.sampai || undefined : prev.sampai
        return {
          ...prev,
          dari: nextDari === dasar.dari ? undefined : nextDari,
          sampai: nextSampai === dasar.sampai ? undefined : nextSampai,
        }
      },
      replace: true,
    })
  }

  const opsiKelTambahan = useMemo(
    () => cakupanKelurahan.map((k) => k.name),
    [cakupanKelurahan],
  )

  const semuaOpsiKel = useMemo(
    () => [...KELS, ...opsiKelTambahan],
    [opsiKelTambahan],
  )

  const kel = useMemo(() => {
    if (!user?.isAdmin) return user?.wilayah?.kelurahan ?? 'all'
    if (!search.kel || search.kel === 'all') return 'all'
    const cocok = semuaOpsiKel.find(
      (k) => normalisasiWilayah(k) === normalisasiWilayah(search.kel!),
    )
    return cocok ?? search.kel
  }, [search.kel, semuaOpsiKel, user])

  const ubahKel = useCallback(
    (nama: string) => {
      const bersih = nama.trim()
      const nilai =
        !bersih || bersih === 'all'
          ? undefined
          : (semuaOpsiKel.find(
              (k) => normalisasiWilayah(k) === normalisasiWilayah(bersih),
            ) ?? bersih)
      // Simpan entri riwayat saat masuk/keluar Kelurahan View agar tombol Back browser/HP kembali ke ringkasan /laporan.
      const gantiAntarKelurahan = Boolean(search.kel && nilai)
      void navigate({
        search: (prev) => ({
          ...prev,
          kel: nilai,
        }),
        replace: gantiAntarKelurahan,
      })
    },
    [navigate, search.kel, semuaOpsiKel],
  )

  const sasaranQ = search.q ?? ''
  const sasaranStatus = search.status ?? 'all'
  const sasaranKel = user?.isAdmin
    ? (search.kel ?? 'all')
    : (user?.wilayah?.kelurahan ?? 'all')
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

  const [cari, setCari] = useState('')
  const [judul, setJudul] = useState(
    'Laporan Kunjungan Rumah PWS · Kota Pasuruan',
  )

  const [gJenis, setGJenis] = useState('all')
  const [gPosy, setGPosy] = useState('all')
  const [gCari, setGCari] = useState('')

  const [ttdNama, setTtdNama] = useState('')
  const [ttdJabatan, setTtdJabatan] = useState('')

  const filtered = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (!dari || r.tanggal >= dari) &&
        (!sampai || r.tanggal <= sampai) &&
        (kel === 'all' ||
          normalisasiWilayah(r.kelurahan) === normalisasiWilayah(kel)) &&
        (!q ||
          r.nama.toLowerCase().includes(q) ||
          (r.nik ?? '').includes(q) ||
          (r.nikKk ?? '').includes(q) ||
          r.formNama.toLowerCase().includes(q)),
    )
  }, [rows, dari, sampai, kel, cari])

  const cakupanKelAktif = useMemo(
    () =>
      kel === 'all'
        ? null
        : (cakupanKelurahan.find(
            (k) => normalisasiWilayah(k.name) === normalisasiWilayah(kel),
          ) ?? null),
    [cakupanKelurahan, kel],
  )

  const labelKelAktif =
    kel === 'all'
      ? ''
      : `Kel. ${formatNamaWilayah(cakupanKelAktif?.name ?? kel)}`

  const totalWargaSasaran = useMemo(
    () => cakupanKelurahan.reduce((acc, k) => acc + k.total, 0),
    [cakupanKelurahan],
  )
  const totalKelurahanTercakup = useMemo(
    () => cakupanKelurahan.filter((k) => k.dikunjungi > 0).length,
    [cakupanKelurahan],
  )

  const cakupanItems: SummaryCardData[] = useMemo(
    () =>
      cakupanKelurahan.map((k) => ({
        name: k.name,
        title: `Kelurahan ${formatNamaWilayah(k.name)}`,
        jiwa: k.total,
        terlayani: k.dikunjungi,
        pct: k.pct,
        sub: k.sub,
      })),
    [cakupanKelurahan],
  )

  const kopRows = filtered.slice(0, 60)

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
    const baris = [
      'Laporan Kunjungan Rumah PWS — Kota Pasuruan',
      ...(labelKelAktif ? [labelKelAktif] : []),
      `Periode ${fmtDate(dari)} – ${fmtDate(sampai)}`,
      kel !== 'all'
        ? `Total ${filtered.length} kunjungan · ${cakupanKelAktif?.dikunjungi ?? 0} dari ${cakupanKelAktif?.total ?? 0} warga dikunjungi`
        : `Total ${filtered.length} kunjungan · ${totalWargaSasaran} warga sasaran`,
      ...(kel === 'all'
        ? [
            cakupanKelurahan
              .map(
                (s) =>
                  `Kel. ${formatNamaWilayah(s.name)}: ${s.dikunjungi}/${s.total}`,
              )
              .join(' · '),
          ]
        : []),
    ]
    navigator.clipboard
      .writeText(baris.join('\n'))
      .then(() => toast('Ringkasan disalin.'))
      .catch(() => toast('Gagal menyalin ringkasan.'))
  }

  return (
    <AppShell>
      <PageHeader title="Laporan" className="no-print" />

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
      </div>

      {activeTab === 'kunjungan' || activeTab === 'kegiatan' ? (
        <>
          <div
            className="no-print mt-4 flex flex-wrap items-center gap-2.5 max-md:grid max-md:grid-cols-2"
            data-tour="laporan-filter"
          >
            <DateRange
              dari={dari}
              sampai={sampai}
              onDari={(v) => ubahRentang({ dari: v })}
              onSampai={(v) => ubahRentang({ sampai: v })}
            />
            {user?.isAdmin ? (
              <KelurahanSelect
                value={kel}
                onChange={ubahKel}
                opsiTambahan={opsiKelTambahan}
                className="max-w-48 max-md:col-span-2 max-md:max-w-none"
              />
            ) : (
              <span className="inline-flex min-h-10 items-center rounded-[6px] border border-line bg-surface-2 px-3 text-sm text-ink">
                Wilayah tugas: Kel.{' '}
                {formatNamaWilayah(user?.wilayah?.kelurahan ?? '')}
              </span>
            )}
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
          {rentangTerbalik ? (
            <p
              role="alert"
              className="no-print mt-3 rounded-lg border border-warn-border bg-warn-soft px-3.5 py-2 text-xs font-medium text-warn"
            >
              Tanggal awal lebih besar dari tanggal akhir. Sesuaikan rentang
              tanggal untuk melihat data.
            </p>
          ) : null}
        </>
      ) : null}

      {activeTab === 'kunjungan' ? (
        <>
          {kel !== 'all' ? (
            <PrioritasSection
              data={prioritasKelurahan}
              kel={kel}
              cari={cari}
              memuat={sedangMemuat}
              onKembali={() => ubahKel('all')}
            />
          ) : (
            <>
              <div
                aria-busy={sedangMemuat}
                className={cn(
                  'no-print mt-5 grid grid-cols-3 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-md:grid-cols-2 max-md:divide-x-0',
                  sedangMemuat && 'opacity-60 transition-opacity',
                )}
              >
                <StatCard
                  flush
                  caption="Total kunjungan"
                  value={filtered.length}
                  className="max-md:border-b max-md:border-r max-md:border-line"
                />
                <StatCard
                  flush
                  caption="Warga sasaran"
                  value={totalWargaSasaran}
                  className="max-md:border-b max-md:border-line"
                />
                <StatCard
                  flush
                  caption="Kelurahan tercakup"
                  value={totalKelurahanTercakup}
                  className="max-md:col-span-2"
                />
              </div>

              <div
                aria-busy={sedangMemuat}
                className={cn(
                  'no-print',
                  sedangMemuat && 'opacity-60 transition-opacity',
                )}
              >
                <KelurahanSection items={cakupanItems} onSelect={ubahKel} />
              </div>

              <DaftarKunjunganSection
                rows={filtered}
                filterKey={`${dari}|${sampai}|${kel}|${cari}`}
                memuat={sedangMemuat}
              />
            </>
          )}

          <KopSection
            title={
              labelKelAktif
                ? `Cetak & Unduh Laporan · ${labelKelAktif}`
                : 'Cetak & Unduh Laporan'
            }
            sub={
              labelKelAktif
                ? `Mencetak & mengunduh daftar kunjungan rumah ${labelKelAktif} pada periode terpilih`
                : undefined
            }
            judul={judul}
            setJudul={setJudul}
            judulLabel="Judul laporan"
            ttdNama={ttdNama}
            setTtdNama={setTtdNama}
            ttdJabatan={ttdJabatan}
            setTtdJabatan={setTtdJabatan}
            countText={`${formatAngka(filtered.length)} catatan kunjungan rumah (maks. 60 ditampilkan pada kop cetak)`}
            onDownloadCsv={downloadCsvKunjunganRumah}
            onCopySummary={copySummary}
          />

          <KopSurat
            judul={judul}
            subtitle={`${labelKelAktif ? `${labelKelAktif} · ` : ''}Periode ${fmtDate(dari)} s.d. ${fmtDate(sampai)} · Form Kunjungan Rumah · ${formatAngka(filtered.length)} kunjungan`}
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
                    {r.kelurahan && r.kelurahan !== '—'
                      ? `Kel. ${formatNamaWilayah(r.kelurahan)}`
                      : '—'}
                  </td>
                  <td className="px-3 py-2 text-muted">{r.petugas}</td>
                  <td className="px-3 py-2">
                    <StatusBadge value="Selesai" />
                  </td>
                </tr>
              )}
            />
          </KopSurat>
        </>
      ) : null}

      {activeTab === 'kegiatan' ? (
        <KegiatanLaporanSection
          rows={kegiatanRows}
          dari={dari}
          sampai={sampai}
          kel={kel}
          jenis={gJenis}
          posy={gPosy}
          cari={gCari}
          ttdNama={ttdNama}
          setTtdNama={setTtdNama}
          ttdJabatan={ttdJabatan}
          setTtdJabatan={setTtdJabatan}
        />
      ) : null}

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

      {activeTab === 'sasaran' ? (
        <DataSasaranSection
          q={sasaranQ}
          status={sasaranStatus}
          kel={sasaranKel}
          page={sasaranPage}
          onFilterChange={ubahFilterSasaran}
        />
      ) : null}
    </AppShell>
  )
}
