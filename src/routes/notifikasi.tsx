import { useEffect, useMemo, useState } from 'react'
import { createFileRoute, useLocation } from '@tanstack/react-router'
import { Skeleton } from '@mantine/core'

import { AppShell } from '@/components/layout'
import {
  PageHeader,
  SectionCard,
  StatCard,
  Select,
  Button,
} from '@/components/ui'
import { requireAuth } from '@/lib/auth/auth'
import { fmtDate, formatNamaWilayah } from '@/lib/utils'
import { computePeriod, filterJadwalTerlambat } from '@/lib/dashboard/warning'
import { WARNING_CONFIG } from '@/lib/dashboard/warning.config'
import {
  SEVERITY_META,
  SEVERITY_URUTAN,
  WARNING_TYPE_LABEL,
} from '@/components/dashboard/severity'
import { FILTER_SEMUA } from '@/lib/notifikasi/ringkasan'
import { JadwalTerlewatList } from '@/components/notifikasi/JadwalTerlewatList'
import { NotifikasiList } from '@/components/notifikasi/NotifikasiList'
import { useNotifikasi } from '@/hooks/notifikasi/use-notifikasi'
import type { FilterNotifikasi } from '@/lib/notifikasi/types'
import { useAuth } from '@/providers/auth'

export const Route = createFileRoute('/notifikasi')({
  beforeLoad: requireAuth,
  component: Notifikasi,
})

function Notifikasi() {
  const { user } = useAuth()
  const [severity, setSeverity] = useState(FILTER_SEMUA)
  const [type, setType] = useState(FILTER_SEMUA)
  const [region, setRegion] = useState(FILTER_SEMUA)

  const filter: FilterNotifikasi = { severity, type, region }
  const { data, warnings, regions, ringkasan, loading, error, reload } =
    useNotifikasi(filter)

  const period = useMemo(() => computePeriod(), [])
  const location = useLocation()

  const jadwalTerlewat = useMemo(
    () =>
      filterJadwalTerlambat(data.jadwal, {
        region: region === FILTER_SEMUA ? undefined : region,
      }),
    [data.jadwal, region],
  )

  const tampilkanJadwal =
    (type === FILTER_SEMUA || type === 'jadwal_terlambat') &&
    (severity === FILTER_SEMUA ||
      severity === WARNING_CONFIG.jadwalTerlambat.severity) &&
    jadwalTerlewat.length > 0

  useEffect(() => {
    if (location.hash !== 'jadwal-terlewat') return
    if (loading || !tampilkanJadwal) return
    document
      .getElementById('jadwal-terlewat')
      ?.scrollIntoView({ block: 'start' })
  }, [location.hash, loading, tampilkanJadwal])

  const adaFilter =
    severity !== FILTER_SEMUA ||
    type !== FILTER_SEMUA ||
    region !== FILTER_SEMUA

  const handleResetFilter = () => {
    setSeverity(FILTER_SEMUA)
    setType(FILTER_SEMUA)
    setRegion(FILTER_SEMUA)
  }

  const totalWarga = data.ringkasan.warga

  return (
    <AppShell>
      <PageHeader
        title="Notifikasi"
        description={`Periode ${fmtDate(period.startDate)} s.d. ${fmtDate(period.endDate)} · Sisa ${period.daysRemaining} hari`}
      />

      <div
        className="mt-6 grid grid-cols-3 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-md:grid-cols-2 max-md:divide-x-0"
        data-tour="notifikasi-ringkasan"
      >
        <StatCard
          flush
          caption="Notifikasi aktif"
          value={
            loading ? (
              <Skeleton height={32} width={56} radius="sm" />
            ) : (
              ringkasan.total
            )
          }
          className="max-md:border-b max-md:border-r max-md:border-line"
        />
        <StatCard
          flush
          caption="Segera ditangani"
          value={
            loading ? (
              <Skeleton height={32} width={56} radius="sm" />
            ) : (
              ringkasan.kritis
            )
          }
          valueClassName={ringkasan.kritis > 0 ? 'text-danger' : undefined}
          className="max-md:border-b max-md:border-line"
        />
        <StatCard
          flush
          caption="Warga terpantau"
          value={
            loading ? (
              <Skeleton height={32} width={72} radius="sm" />
            ) : (
              totalWarga
            )
          }
          className="max-md:col-span-2"
        />
      </div>

      {tampilkanJadwal ? (
        <div id="jadwal-terlewat" className="scroll-mt-4">
          <SectionCard
            title={`Jadwal Kunjungan Terlewat (${jadwalTerlewat.length})`}
          >
            <JadwalTerlewatList items={jadwalTerlewat} />
          </SectionCard>
        </div>
      ) : null}

      <SectionCard
        title="Daftar Notifikasi"
        actions={
          <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:w-full max-md:grid-cols-2">
            <Select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              aria-label="Filter tingkat keseriusan"
              className="min-h-10! w-auto! py-1.5! text-sm! max-md:w-full!"
            >
              <option value={FILTER_SEMUA}>Semua tingkat</option>
              {SEVERITY_URUTAN.map((s) => (
                <option key={s} value={s}>
                  {SEVERITY_META[s].label}
                </option>
              ))}
            </Select>

            <Select
              value={type}
              onChange={(e) => setType(e.target.value)}
              aria-label="Filter jenis notifikasi"
              className="min-h-10! w-auto! py-1.5! text-sm! max-md:w-full!"
            >
              <option value={FILTER_SEMUA}>Semua jenis</option>
              {Object.entries(WARNING_TYPE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>

            {user?.isAdmin ? (
              <Select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label="Filter kelurahan"
                className="min-h-10! w-auto! py-1.5! text-sm! max-md:col-span-2 max-md:w-full!"
              >
                <option value={FILTER_SEMUA}>Semua kelurahan</option>
                {regions.map((r) => (
                  <option key={r} value={r}>
                    Kel. {formatNamaWilayah(r)}
                  </option>
                ))}
              </Select>
            ) : null}

            {adaFilter ? (
              <Button size="sm" variant="default" onClick={handleResetFilter}>
                Reset
              </Button>
            ) : null}
          </div>
        }
      >
        {error ? (
          <div className="rounded-[8px] border border-danger-border bg-danger-soft p-4 text-sm text-danger">
            <p>{error}</p>
            <Button
              size="sm"
              variant="danger"
              onClick={() => void reload()}
              className="mt-3"
            >
              Coba lagi
            </Button>
          </div>
        ) : loading ? (
          <div className="space-y-3 py-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={56} radius="md" />
            ))}
          </div>
        ) : (
          <NotifikasiList
            warnings={warnings}
            kosong={
              adaFilter
                ? 'Tidak ada notifikasi yang cocok dengan filter ini.'
                : 'Semua cakupan dan jadwal kunjungan sedang beres.'
            }
          />
        )}
      </SectionCard>
    </AppShell>
  )
}
