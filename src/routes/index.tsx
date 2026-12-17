import { useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Skeleton } from '@mantine/core'
import { Plus } from 'lucide-react'
import { getDashboardData } from '@/lib/api/server-fns'
import { fmtDate, formatNamaWilayah } from '@/lib/utils'
import { PAGE_SIZE } from '@/lib/constants'
import { requireAuth } from '@/lib/auth/auth'
import { AppShell } from '@/components/layout'
import {
  DataTable,
  KelurahanSection,
  PerluPerhatian,
} from '@/components/shared'
import { MobileRow, Td, Tr } from '@/components/shared/DataTable'
import type { SummaryCardData } from '@/components/shared'
import {
  ButtonLink,
  PageHeader,
  SectionCard,
  StatCard,
  Select,
  StatusBadge,
} from '@/components/ui'
import { paginate } from '@/lib/laporan/report-shared'
import { useKunjunganRumahTrend } from '@/hooks/dashboard/use-kunjungan-rumah-trend'
import { KunjunganRumahTrendChart } from '@/components/dashboard/KunjunganRumahTrendChart'
import { PrioritasKelurahanDrawer } from '@/components/dashboard/PrioritasKelurahanDrawer'
import { buildWarnings, computePeriod } from '@/lib/dashboard/warning'

export const Route = createFileRoute('/')({
  beforeLoad: requireAuth,
  loader: async () => await getDashboardData(),
  pendingComponent: DashboardPending,
  component: Dashboard,
})

function DashboardPending() {
  return (
    <AppShell>
      <PageHeader title="Dashboard PWS" />
      <Skeleton height={16} width="38%" mt={8} radius="sm" />
      <Skeleton height={104} mt={20} radius="md" />
      <div className="mt-6 grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} height={116} radius="md" />
        ))}
      </div>
      <Skeleton height={180} mt={24} radius="md" />
      <Skeleton height={260} mt={24} radius="md" />
    </AppShell>
  )
}

function Dashboard() {
  const data = Route.useLoaderData()
  const { data: trendData, loading: trendLoading } = useKunjunganRumahTrend()

  const [statusF, setStatusF] = useState('all')
  const [wilayahF, setWilayahF] = useState('all')
  const [sortKey, setSortKey] = useState<string | null>('tgl')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [kelurahanDipilih, setKelurahanDipilih] = useState<string | null>(null)

  const prioritasTerpilih = useMemo(
    () =>
      kelurahanDipilih
        ? (data.prioritasKelurahan.find(
            (item) => item.kelurahan === kelurahanDipilih,
          ) ?? null)
        : null,
    [data.prioritasKelurahan, kelurahanDipilih],
  )

  const items: SummaryCardData[] = useMemo(
    () =>
      data.kelurahan.map((k) => ({
        name: k.name,
        title: `Kelurahan ${formatNamaWilayah(k.name)}`,
        jiwa: k.total,
        terlayani: k.dikunjungi,
        pct: k.pct,
        sub: k.sub,
      })),
    [data.kelurahan],
  )

  // Dependency kosong: objek stabil, tidak memicu recompute tiap render
  const period = useMemo(() => computePeriod(), [])

  const warnings = useMemo(
    () =>
      buildWarnings(
        { regions: data.kelurahan },
        { region: wilayahF === 'all' ? undefined : wilayahF },
      ),
    [data.kelurahan, wilayahF],
  )

  const filtered = useMemo(() => {
    const list = data.recent.filter(
      (r) => statusF === 'all' || r.petugas === statusF,
    )
    if (sortKey === 'tgl') {
      list.sort(
        (a, b) =>
          a.tanggal.localeCompare(b.tanggal) * (sortDir === 'asc' ? 1 : -1),
      )
    }
    return list
  }, [data.recent, statusF, sortKey, sortDir])

  const paginated = paginate(filtered, page, PAGE_SIZE)
  const { maxPage, pageClamped, pageRows, info } = paginated

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Dashboard PWS"
        description={`Periode ${fmtDate(period.startDate)} s.d. ${fmtDate(period.endDate)} · Sisa ${period.daysRemaining} hari`}
        actions={
          <ButtonLink
            to="/kunjungan-rumah"
            variant="primary"
            className="max-md:w-full!"
          >
            <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Catat Kunjungan Rumah</span>
          </ButtonLink>
        }
      />

      {/* Satu strip ringkasan terbagi 1px di atas bidang terbuka */}
      <div
        className="mt-6 grid grid-cols-3 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-md:grid-cols-2 max-md:divide-x-0"
        data-tour="dashboard-statistik"
      >
        <StatCard
          flush
          caption="Warga terdata"
          value={data.totals.warga}
          className="max-md:border-b max-md:border-r max-md:border-line"
        />
        <StatCard
          flush
          caption="Sudah dikunjungi"
          value={data.totals.dikunjungi}
          className="max-md:border-b max-md:border-line"
        />
        <StatCard
          flush
          caption="Total catatan kunjungan"
          value={data.totals.kunjunganRumah}
          className="max-md:col-span-2"
        />
      </div>

      <KelurahanSection
        items={items}
        onSelect={(name) => setKelurahanDipilih(name)}
      />

      {kelurahanDipilih ? (
        <PrioritasKelurahanDrawer
          kelurahan={kelurahanDipilih}
          data={prioritasTerpilih}
          onClose={() => setKelurahanDipilih(null)}
        />
      ) : null}

      {/* Dua blok sejajar di layar lebar agar peringatan dan tren langsung terbaca tanpa gulir */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <PerluPerhatian
          warnings={warnings}
          regions={data.kelurahan.map((k) => k.name)}
          region={wilayahF}
          onRegionChange={setWilayahF}
          limit={4}
          className="mt-0! xl:col-span-7"
        />

        <SectionCard
          title="Tren Kunjungan Rumah"
          className="mt-0! flex flex-col xl:col-span-5"
          bodyClassName="flex flex-1 flex-col justify-center"
        >
          <KunjunganRumahTrendChart
            data={trendData}
            loading={trendLoading}
            height={325}
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Catatan Terbaru"
        actions={
          <div className="flex flex-wrap items-center gap-3 max-md:w-full">
            <Select
              value={statusF}
              onChange={(e) => {
                setStatusF(e.target.value)
                setPage(1)
              }}
              aria-label="Filter petugas"
              className="min-h-10! w-auto! py-1.5! text-sm! max-md:w-full!"
            >
              <option value="all">Semua petugas</option>
              {[...new Set(data.recent.map((r) => r.petugas))].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </Select>
          </div>
        }
      >
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            Belum ada catatan kunjungan.
          </p>
        ) : (
          <DataTable
            flat
            columns={[
              { key: 'tgl', label: 'Tanggal', sortable: true },
              { key: 'form', label: 'Formulir' },
              { key: 'nama', label: 'Warga' },
              { key: 'petugas', label: 'Petugas' },
              { key: 'status', label: 'Status' },
              { key: 'aksi', label: '', align: 'right' },
            ]}
            rows={pageRows}
            renderRow={(row) => (
              <Tr key={row.id}>
                <Td className="num whitespace-nowrap text-ink">
                  {fmtDate(row.tanggal)}
                </Td>
                <Td>
                  <div className="font-medium text-ink-strong">
                    {row.formNama}
                  </div>
                  {row.kelurahan && row.kelurahan !== '—' ? (
                    <div className="mt-0.5 text-xs text-muted">
                      Kel. {formatNamaWilayah(row.kelurahan)}
                    </div>
                  ) : null}
                </Td>
                <Td>
                  <div className="font-medium text-ink-strong">
                    {row.nama && row.nama !== '—' ? row.nama : 'Tanpa warga'}
                  </div>
                  {(row.nikKk ?? row.nik) ? (
                    <div className="num mt-0.5 text-xs text-muted">
                      NIK {row.nikKk ?? row.nik}
                    </div>
                  ) : null}
                </Td>
                <Td className="text-muted">{row.petugas}</Td>
                <Td>
                  <StatusBadge value="Selesai" />
                </Td>
                <Td className="text-right">
                  {row.ref ? (
                    <Link
                      to="/sasaran/$ref"
                      params={{ ref: row.ref }}
                      className="inline-flex min-h-9 items-center rounded-[6px] border border-control bg-surface px-3 text-sm font-medium text-ink transition-colors duration-180 hover:border-accent hover:text-[var(--color-accent-ink)]"
                    >
                      Lihat
                    </Link>
                  ) : (
                    <span className="text-muted">-</span>
                  )}
                </Td>
              </Tr>
            )}
            renderMobileRow={(row) => (
              <MobileRow key={row.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink-strong">
                      {row.nama && row.nama !== '—' ? row.nama : row.formNama}
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      {row.kelurahan && row.kelurahan !== '—'
                        ? `Kel. ${formatNamaWilayah(row.kelurahan)} · `
                        : ''}
                      {fmtDate(row.tanggal)} · {row.petugas}
                    </div>
                  </div>
                  <StatusBadge value="Selesai" />
                </div>
                {row.ref ? (
                  <div className="mt-2.5">
                    <Link
                      to="/sasaran/$ref"
                      params={{ ref: row.ref }}
                      className="inline-flex min-h-10 items-center rounded-[6px] border border-control bg-surface px-3.5 text-sm font-semibold text-ink transition-colors duration-180 hover:border-accent hover:text-[var(--color-accent-ink)]"
                    >
                      Lihat detail
                    </Link>
                  </div>
                ) : null}
              </MobileRow>
            )}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSort}
            info={info}
            page={pageClamped}
            canPrev={pageClamped > 1}
            canNext={pageClamped < maxPage}
            onPrev={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(maxPage, p + 1))}
          />
        )}
      </SectionCard>
    </AppShell>
  )
}
