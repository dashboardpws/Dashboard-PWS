import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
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
import type {
  BarisPrioritasKelurahan,
  KelompokKkPrioritas,
  PrioritasKelurahan,
  WargaPrioritasRingkas,
} from '@/lib/dashboard/prioritas-kelurahan'
import { fmtDate, formatAngka, formatNamaWilayah, pctOf } from '@/lib/utils'

interface PrioritasSectionProps {
  data: readonly PrioritasKelurahan[]
  kel: string
  onKelChange: (kel: string) => void
}

/**
 * Data loader pada tab yang sudah terbuka bisa berbentuk lama (sebelum field
 * `kelompokKk` ada) saat JS komponen ter-HMR; tampilkan tanpa kelompok
 * daripada gagal render seluruh halaman. Refresh halaman memuat data baru.
 */
function kelompokKkDariBaris(
  row: BarisPrioritasKelurahan,
): KelompokKkPrioritas[] {
  const kelompok: unknown = row.kelompokKk
  return Array.isArray(kelompok) ? (kelompok as KelompokKkPrioritas[]) : []
}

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

  // Lookup warga berprioritas per kode → ref dan hitungan per KK dihitung
  // sekali di sini, bukan dibuat ulang di dalam loop render JSX.
  // Pengelompokan KK sendiri berasal dari lib (`row.kelompokKk`) agar kunci
  // rumah tangga selalu sama dengan kunci yang dibangun server.
  const { wargaBerprioritasPerKode, jumlahBerprioritasPerKk } = useMemo(() => {
    const perKodeBaru = new Map<string, Map<string, WargaPrioritasRingkas>>()
    const perKkBaru = new Map<string, number>()
    for (const row of rekap.prioritas) {
      const perRef = new Map<string, WargaPrioritasRingkas>()
      for (const w of row.warga) perRef.set(w.ref, w)
      perKodeBaru.set(row.kode, perRef)
      for (const kelompok of kelompokKkDariBaris(row)) {
        perKkBaru.set(
          `${row.kode}::${kelompok.kunci}`,
          kelompok.anggota.filter((a) => perRef.has(a.ref)).length,
        )
      }
    }
    return {
      wargaBerprioritasPerKode: perKodeBaru,
      jumlahBerprioritasPerKk: perKkBaru,
    }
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

  // Dropdown bertingkat mulai tertutup agar daftar panjang tidak langsung
  // memenuhi layar; kunci KK menyertakan kode prioritasnya.
  const [prioritasTerbuka, setPrioritasTerbuka] = useState<ReadonlySet<string>>(
    new Set(),
  )
  const [kkTerbuka, setKkTerbuka] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    setPrioritasTerbuka(new Set())
    setKkTerbuka(new Set())
  }, [kel])

  const toggle = (
    setter: React.Dispatch<React.SetStateAction<ReadonlySet<string>>>,
    kunci: string,
  ) =>
    setter((sekarang) => {
      const berikut = new Set(sekarang)
      if (berikut.has(kunci)) berikut.delete(kunci)
      else berikut.add(kunci)
      return berikut
    })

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
          <div className="space-y-3">
            {rekap.prioritas.map((row, idx) => {
              const warna =
                warnaPerKode.get(row.kode) ?? warnaPrioritas(row.kode, idx)
              const terbuka = prioritasTerbuka.has(row.kode)
              const kelompokKk = kelompokKkDariBaris(row)
              const wargaBerprioritasPerRef = wargaBerprioritasPerKode.get(
                row.kode,
              )
              return (
                <div
                  key={row.kode}
                  className="rounded-xl border border-line bg-surface p-4"
                >
                  <button
                    type="button"
                    aria-expanded={terbuka}
                    onClick={() => toggle(setPrioritasTerbuka, row.kode)}
                    className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {terbuka ? (
                        <ChevronDown
                          size={16}
                          aria-hidden="true"
                          className="shrink-0 text-muted"
                        />
                      ) : (
                        <ChevronRight
                          size={16}
                          aria-hidden="true"
                          className="shrink-0 text-muted"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: warna }}
                      />
                      <span className="truncate text-sm font-semibold text-ink-strong">
                        {row.nama}
                      </span>
                    </span>
                    <span className="num text-sm text-muted">
                      <strong className="text-ink-strong">{row.pct}%</strong> ·{' '}
                      {formatAngka(row.jumlah)} warga ·{' '}
                      {formatAngka(kelompokKk.length)} KK
                    </span>
                  </button>
                  <ProgressBar
                    value={row.pct}
                    barColor={warna}
                    className="mt-2.5"
                  />

                  {terbuka ? (
                    row.warga.length === 0 ? (
                      <p className="mt-3 text-[13px] text-muted">
                        Belum ada warga dengan prioritas ini.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {kelompokKk.map((kelompok) => {
                          const kunciKk = `${row.kode}::${kelompok.kunci}`
                          const kkDibuka = kkTerbuka.has(kunciKk)
                          const jumlahBerprioritas =
                            jumlahBerprioritasPerKk.get(kunciKk) ?? 0
                          return (
                            <div
                              key={kelompok.kunci}
                              className="rounded-lg border border-line-2 bg-surface-warm px-3 py-2.5"
                            >
                              <button
                                type="button"
                                aria-expanded={kkDibuka}
                                onClick={() => toggle(setKkTerbuka, kunciKk)}
                                className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 text-left"
                              >
                                <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-ink-strong">
                                  {kkDibuka ? (
                                    <ChevronDown
                                      size={15}
                                      aria-hidden="true"
                                      className="shrink-0 text-muted"
                                    />
                                  ) : (
                                    <ChevronRight
                                      size={15}
                                      aria-hidden="true"
                                      className="shrink-0 text-muted"
                                    />
                                  )}
                                  <span className="truncate">
                                    KK {kelompok.namaKk}
                                  </span>
                                </span>
                                <span className="num text-xs text-muted">
                                  {kel === 'all' && kelompok.kelurahan
                                    ? `Kel. ${formatNamaWilayah(kelompok.kelurahan)} · `
                                    : ''}
                                  {formatAngka(kelompok.anggota.length)} anggota
                                  · {formatAngka(jumlahBerprioritas)} dengan
                                  prioritas ini
                                </span>
                              </button>

                              {kkDibuka ? (
                                <ul className="mt-2 space-y-1">
                                  {kelompok.anggota.map((anggota) => {
                                    const wargaPrioritas =
                                      wargaBerprioritasPerRef?.get(anggota.ref)
                                    const punyaPrioritas = !!wargaPrioritas
                                    return (
                                      <li
                                        key={anggota.ref}
                                        // Highlight tanpa color-mix() agar tetap
                                        // terbaca di WebView Android lama: garis
                                        // kiri berwarna prioritas + latar surface.
                                        style={
                                          punyaPrioritas
                                            ? { borderLeftColor: warna }
                                            : undefined
                                        }
                                        className={`flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-md border-l-[3px] px-2 py-1.5 text-sm ${
                                          punyaPrioritas
                                            ? 'border-solid bg-surface'
                                            : 'border-transparent'
                                        }`}
                                      >
                                        <span className="flex min-w-0 items-center gap-2">
                                          <span
                                            aria-hidden="true"
                                            className="h-2 w-2 shrink-0 rounded-full"
                                            style={{
                                              background: punyaPrioritas
                                                ? warna
                                                : 'var(--color-line)',
                                            }}
                                          />
                                          <Link
                                            to="/sasaran/$ref"
                                            params={{ ref: anggota.ref }}
                                            className={
                                              punyaPrioritas
                                                ? 'font-semibold text-accent hover:underline'
                                                : 'font-medium text-ink hover:underline'
                                            }
                                          >
                                            {anggota.nama}
                                          </Link>
                                          {anggota.kepala ? (
                                            <span className="text-xs text-muted">
                                              (Kepala KK)
                                            </span>
                                          ) : null}
                                          {punyaPrioritas ? (
                                            <span className="rounded-full bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-ink-strong">
                                              {row.nama}
                                            </span>
                                          ) : null}
                                        </span>
                                        {punyaPrioritas ? (
                                          <span className="num shrink-0 text-xs text-muted">
                                            {wargaPrioritas.tanggal
                                              ? fmtDate(wargaPrioritas.tanggal)
                                              : '—'}
                                          </span>
                                        ) : null}
                                      </li>
                                    )
                                  })}
                                </ul>
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    )
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </SectionCard>
    </>
  )
}
