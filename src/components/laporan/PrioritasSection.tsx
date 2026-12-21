import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { DonutChart } from '@mantine/charts'
import {
  KelurahanSelect,
  ProgressBar,
  SectionCard,
  StatCard,
} from '@/components/ui'
import { warnaPrioritas } from '@/components/dashboard/prioritas-warna'
import { gabungPrioritasKelurahan } from '@/lib/dashboard/prioritas-kelurahan'
import type { PrioritasKelurahan } from '@/lib/dashboard/prioritas-kelurahan'
import { fmtDate, formatAngka, formatNamaWilayah, pctOf } from '@/lib/utils'

interface PrioritasSectionProps {
  data: readonly PrioritasKelurahan[]
  kel: string
  onKelChange: (kel: string) => void
}

/**
 * Rekap prioritas keseluruhan lintas kelurahan maupun per kelurahan di /laporan.
 * Menampilkan ringkasan cakupan, grafik sebaran semua prioritas, dan daftar
 * lengkap warga untuk masing-masing prioritas beserta tautan ke detail warga.
 */
export function PrioritasSection({
  data,
  kel,
  onKelChange,
}: PrioritasSectionProps) {
  const rekap = useMemo(() => gabungPrioritasKelurahan(data, kel), [data, kel])

  const warnaPerKode = useMemo(() => {
    const map = new Map<string, string>()
    rekap.prioritas.forEach((row, idx) => {
      map.set(row.kode, warnaPrioritas(row.kode, idx))
    })
    return map
  }, [rekap.prioritas])

  const segmenChart = useMemo(
    () =>
      rekap.prioritas
        .filter((row) => row.jumlah > 0)
        .map((row, idx) => ({
          kode: row.kode,
          name: row.nama,
          value: row.jumlah,
          pctWarga: row.pct,
          color: warnaPerKode.get(row.kode) ?? warnaPrioritas(row.kode, idx),
        })),
    [rekap.prioritas, warnaPerKode],
  )

  const totalTandaPrioritas = useMemo(
    () => segmenChart.reduce((acc, item) => acc + item.value, 0),
    [segmenChart],
  )

  const labelWilayah =
    kel === 'all' ? 'Semua kelurahan' : `Kel. ${formatNamaWilayah(kel)}`

  return (
    <>
      <div className="no-print mt-4 flex flex-wrap items-center gap-2.5">
        <KelurahanSelect
          value={kel}
          onChange={onKelChange}
          className="max-w-56 max-md:w-full max-md:max-w-none"
        />
      </div>

      <div className="no-print mt-5 grid grid-cols-4 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-md:grid-cols-2 max-md:divide-x-0">
        <StatCard
          flush
          caption="Total warga"
          value={rekap.total}
          className="max-md:border-b max-md:border-r max-md:border-line"
        />
        <StatCard
          flush
          caption="Sudah dikunjungi"
          value={rekap.dikunjungi}
          sub={`${formatAngka(rekap.belumDikunjungi)} belum dikunjungi`}
          className="max-md:border-b max-md:border-line"
        />
        <StatCard
          flush
          caption="Punya prioritas"
          value={rekap.denganPrioritas}
          sub={`${pctOf(rekap.denganPrioritas, rekap.total)}% dari total warga`}
          className="max-md:border-r max-md:border-line"
        />
        <StatCard
          flush
          caption="Tanpa prioritas"
          value={rekap.tanpaPrioritas}
          sub="Sudah dikunjungi"
        />
      </div>

      <SectionCard
        className="no-print"
        title="Sebaran Prioritas"
        sub={labelWilayah}
        actions={
          <span className="num text-sm font-medium text-muted">
            {formatAngka(rekap.denganPrioritas)} warga berprioritas
          </span>
        }
      >
        {segmenChart.length === 0 ? (
          <p className="rounded-xl border border-dashed border-control bg-surface-warm px-4 py-8 text-center text-sm text-muted">
            Belum ada warga dengan catatan prioritas di {labelWilayah}.
          </p>
        ) : (
          <>
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
              <div className="shrink-0">
                <DonutChart
                  data={segmenChart}
                  size={200}
                  thickness={28}
                  withLabels={false}
                  chartLabel={`${formatAngka(rekap.denganPrioritas)} warga`}
                  valueFormatter={(value) => `${formatAngka(value)} warga`}
                  tooltipDataSource="segment"
                />
              </div>
              <ul className="w-full divide-y divide-line-2">
                {segmenChart.map((item) => {
                  const porsiPrioritas = pctOf(item.value, totalTandaPrioritas)
                  return (
                    <li
                      key={item.kode}
                      className="flex items-center gap-2.5 py-2.5 text-sm"
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: item.color }}
                      />
                      <span className="min-w-0 flex-1 truncate font-medium text-ink">
                        {item.name}
                      </span>
                      <span className="num font-semibold text-ink-strong">
                        {formatAngka(item.value)}
                      </span>
                      <span className="num text-xs text-muted">
                        warga ({porsiPrioritas}%)
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
            {totalTandaPrioritas > rekap.denganPrioritas ? (
              <p className="mt-4 text-xs text-muted">
                Satu warga dapat memiliki lebih dari satu prioritas (total{' '}
                {formatAngka(totalTandaPrioritas)} catatan prioritas pada{' '}
                {formatAngka(rekap.denganPrioritas)} warga).
              </p>
            ) : null}
          </>
        )}
      </SectionCard>

      <SectionCard
        className="no-print"
        title="Daftar Warga per Prioritas"
        sub={`${labelWilayah} · status berdasarkan kunjungan terakhir`}
      >
        {rekap.prioritas.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            Belum ada kategori prioritas aktif.
          </p>
        ) : (
          <div className="space-y-4">
            {rekap.prioritas.map((row, idx) => {
              const warna =
                warnaPerKode.get(row.kode) ?? warnaPrioritas(row.kode, idx)
              return (
                <div
                  key={row.kode}
                  className="rounded-xl border border-line bg-surface p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: warna }}
                      />
                      <h3 className="text-sm font-semibold text-ink-strong">
                        {row.nama}
                      </h3>
                    </div>
                    <span className="num text-sm text-muted">
                      <strong className="text-ink-strong">{row.pct}%</strong> ·{' '}
                      {formatAngka(row.jumlah)} warga
                    </span>
                  </div>
                  <ProgressBar
                    value={row.pct}
                    barColor={warna}
                    className="mt-2.5"
                  />

                  {row.warga.length === 0 ? (
                    <p className="mt-3 text-[13px] text-muted">
                      Belum ada warga dengan prioritas ini.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-line-2">
                      {row.warga.map((w, i) => (
                        <li
                          key={`${w.ref}-${i}`}
                          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 text-sm"
                        >
                          <div className="min-w-0">
                            <Link
                              to="/sasaran/$ref"
                              params={{ ref: w.ref }}
                              className="font-medium text-accent hover:underline"
                            >
                              {w.nama}
                            </Link>
                            {w.kelurahan ? (
                              <span className="ml-2 text-xs text-muted">
                                Kel. {formatNamaWilayah(w.kelurahan)}
                              </span>
                            ) : null}
                          </div>
                          <span className="num shrink-0 text-xs text-muted">
                            {w.tanggal ? fmtDate(w.tanggal) : '—'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </SectionCard>
    </>
  )
}
