import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ChevronDown, ChevronRight, FileText } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { DonutChart } from '@mantine/charts'
import { Button, ProgressBar, SectionCard, StatCard } from '@/components/ui'
import {
  PrioritasAktifToggle,
  useTogglePrioritasAktif,
} from '@/components/shared/PrioritasAktifToggle'
import { warnaPrioritas } from '@/components/dashboard/prioritas-warna'
import {
  filterKelompokKk,
  gabungPrioritasKelurahan,
  kelompokKkAman,
} from '@/lib/dashboard/prioritas-kelurahan'
import type {
  PrioritasKelurahan,
  WargaPrioritasRingkas,
} from '@/lib/dashboard/prioritas-kelurahan'
import {
  cn,
  fmtDate,
  formatAngka,
  formatNamaWilayah,
  formatPersenRingkas,
  pctOf,
} from '@/lib/utils'

interface PrioritasSectionProps {
  data: readonly PrioritasKelurahan[]
  kel: string
  cari?: string
  memuat?: boolean
  onKembali: () => void
}

export function PrioritasSection({
  data,
  kel,
  cari = '',
  memuat = false,
  onKembali,
}: PrioritasSectionProps) {
  const { pendingKode, toggle: togglePrioritas } = useTogglePrioritasAktif()
  const rekap = useMemo(() => gabungPrioritasKelurahan(data, kel), [data, kel])
  const adaPencarian = cari.trim().length > 0

  const warnaPerKode = useMemo(() => {
    const map = new Map<string, string>()
    rekap.prioritas.forEach((row, idx) => {
      map.set(row.kode, warnaPrioritas(row.kode, idx))
    })
    return map
  }, [rekap.prioritas])

  // Lookup warga berprioritas per kode → ref dan hitungan per KK dihitung
  // sekali di sini, bukan dibuat ulang di dalam loop render JSX.
  const {
    wargaBerprioritasPerKode,
    jumlahBerprioritasPerKk,
    wargaPrioritasAktif,
  } = useMemo(() => {
    const perKodeBaru = new Map<string, Map<string, WargaPrioritasRingkas>>()
    const perKkBaru = new Map<string, number>()
    const refAktif = new Set<string>()
    for (const row of rekap.prioritas) {
      const perRef = new Map<string, WargaPrioritasRingkas>()
      for (const w of row.warga) {
        perRef.set(w.ref, w)
        if (row.aktif) refAktif.add(w.ref)
      }
      perKodeBaru.set(row.kode, perRef)
      for (const kelompok of kelompokKkAman(row)) {
        perKkBaru.set(
          `${row.kode}::${kelompok.kunci}`,
          kelompok.anggota.filter((a) => perRef.has(a.ref)).length,
        )
      }
    }
    return {
      wargaBerprioritasPerKode: perKodeBaru,
      jumlahBerprioritasPerKk: perKkBaru,
      wargaPrioritasAktif: refAktif.size,
    }
  }, [rekap.prioritas])

  // Selaraskan angka kartu ringkasan & DonutChart dengan prioritas yang aktif agar tidak bertolak belakang saat prioritas dinonaktifkan.
  const tanpaPrioritasAktif = Math.max(
    0,
    rekap.dikunjungi - wargaPrioritasAktif,
  )

  const segmenChart = useMemo(
    () =>
      rekap.prioritas
        .filter((row) => row.aktif && row.jumlah > 0)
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

  const barisDenganFilter = useMemo(
    () =>
      rekap.prioritas.map((row) => {
        const semuaKelompokKk = kelompokKkAman(row)
        const kelompokKk = filterKelompokKk(semuaKelompokKk, cari)
        return { row, semuaKelompokKk, kelompokKk }
      }),
    [rekap.prioritas, cari],
  )

  const totalKkCocok = useMemo(
    () =>
      new Set(
        barisDenganFilter.flatMap((item) =>
          item.kelompokKk.map((k) => k.kunci),
        ),
      ).size,
    [barisDenganFilter],
  )

  const labelWilayah = `Kel. ${formatNamaWilayah(rekap.kelurahan || kel)}`

  // Dropdown bertingkat mulai tertutup agar daftar panjang tidak langsung
  // memenuhi layar; saat pencarian aktif, kategori yang cocok terbuka otomatis
  // namun tetap bisa ditutup manual lewat state penutupan terpisah.
  const [prioritasTerbuka, setPrioritasTerbuka] = useState<ReadonlySet<string>>(
    new Set(),
  )
  const [kkTerbuka, setKkTerbuka] = useState<ReadonlySet<string>>(new Set())
  const [prioritasDitutupCari, setPrioritasDitutupCari] = useState<
    ReadonlySet<string>
  >(new Set())
  const [kkDitutupCari, setKkDitutupCari] = useState<ReadonlySet<string>>(
    new Set(),
  )

  useEffect(() => {
    setPrioritasTerbuka(new Set())
    setKkTerbuka(new Set())
  }, [kel])

  useEffect(() => {
    setPrioritasDitutupCari(new Set())
    setKkDitutupCari(new Set())
  }, [cari, kel])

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
    <div
      aria-busy={memuat}
      className={cn(memuat && 'opacity-60 transition-opacity')}
    >
      <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Button size="sm" variant="default" onClick={onKembali}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Semua kelurahan</span>
          </Button>
          <h2 className="text-base font-semibold text-ink-strong">
            {labelWilayah}
          </h2>
        </div>
      </div>

      <div className="no-print mt-4 grid grid-cols-4 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-md:grid-cols-2 max-md:divide-x-0">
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
          value={wargaPrioritasAktif}
          sub={`${formatPersenRingkas(wargaPrioritasAktif, rekap.total, pctOf(wargaPrioritasAktif, rekap.total))} dari total warga`}
          className="max-md:border-r max-md:border-line"
        />
        <StatCard
          flush
          caption="Tanpa prioritas"
          value={tanpaPrioritasAktif}
          sub="Sudah dikunjungi"
        />
      </div>

      <SectionCard
        className="no-print"
        title="Sebaran Prioritas"
        sub={labelWilayah}
        actions={
          <span className="num text-sm font-medium text-muted">
            {formatAngka(wargaPrioritasAktif)} warga berprioritas
          </span>
        }
      >
        {segmenChart.length === 0 ? (
          <p className="rounded-xl border border-dashed border-control bg-surface-warm px-4 py-8 text-center text-sm text-muted">
            Belum ada warga dengan catatan prioritas aktif di {labelWilayah}{' '}
            pada periode ini.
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
                  chartLabel={`${formatAngka(wargaPrioritasAktif)} warga`}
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
            {totalTandaPrioritas > wargaPrioritasAktif ? (
              <p className="mt-4 text-xs text-muted">
                Satu warga dapat memiliki lebih dari satu prioritas (total{' '}
                {formatAngka(totalTandaPrioritas)} catatan prioritas pada{' '}
                {formatAngka(wargaPrioritasAktif)} warga).
              </p>
            ) : null}
          </>
        )}
      </SectionCard>

      <SectionCard
        className="no-print"
        title="Daftar Warga per Prioritas"
        sub={`${labelWilayah} · status berdasarkan kunjungan terakhir pada periode`}
        actions={
          adaPencarian ? (
            <span className="num text-sm font-medium text-muted">
              {formatAngka(totalKkCocok)} KK cocok
            </span>
          ) : undefined
        }
      >
        {rekap.prioritas.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            Belum ada kategori prioritas.
          </p>
        ) : adaPencarian && totalKkCocok === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            Tidak ada rumah tangga atau anggota yang cocok dengan &ldquo;
            {cari.trim()}&rdquo; di {labelWilayah}.
          </p>
        ) : (
          <div className="space-y-3">
            {barisDenganFilter.map(
              ({ row, semuaKelompokKk, kelompokKk }, idx) => {
                // Saat pencarian aktif, sembunyikan kategori yang tidak memiliki hasil dan buka otomatis kategori yang cocok.
                if (adaPencarian && kelompokKk.length === 0) return null
                const warna =
                  warnaPerKode.get(row.kode) ?? warnaPrioritas(row.kode, idx)
                const terbuka = adaPencarian
                  ? !prioritasDitutupCari.has(row.kode)
                  : prioritasTerbuka.has(row.kode)
                const wargaBerprioritasPerRef = wargaBerprioritasPerKode.get(
                  row.kode,
                )
                return (
                  <div
                    key={row.kode}
                    className={cn(
                      'rounded-xl border border-line p-4 transition-colors',
                      row.aktif ? 'bg-surface' : 'bg-surface-warm',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        aria-expanded={terbuka}
                        onClick={() =>
                          toggle(
                            adaPencarian
                              ? setPrioritasDitutupCari
                              : setPrioritasTerbuka,
                            row.kode,
                          )
                        }
                        className={cn(
                          'flex min-w-0 flex-1 cursor-pointer flex-wrap items-center justify-between gap-2 text-left',
                          !row.aktif && 'opacity-50 grayscale',
                        )}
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
                          {!row.aktif ? (
                            <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-muted">
                              Nonaktif
                            </span>
                          ) : null}
                        </span>
                        <span className="num text-sm text-muted">
                          <strong className="text-ink-strong">
                            {formatPersenRingkas(
                              row.jumlah,
                              rekap.total,
                              row.pct,
                            )}
                          </strong>{' '}
                          · {formatAngka(row.jumlah)} warga ·{' '}
                          {adaPencarian
                            ? `${formatAngka(kelompokKk.length)} dari ${formatAngka(semuaKelompokKk.length)} KK cocok`
                            : `${formatAngka(semuaKelompokKk.length)} KK`}
                        </span>
                      </button>
                      <PrioritasAktifToggle
                        kode={row.kode}
                        nama={row.nama}
                        aktif={row.aktif}
                        terdaftar={row.terdaftar}
                        disabled={pendingKode === row.kode}
                        onToggle={(aktif) =>
                          void togglePrioritas(row.kode, row.nama, aktif)
                        }
                      />
                    </div>
                    <div className={cn(!row.aktif && 'opacity-50 grayscale')}>
                      <ProgressBar
                        value={row.pct}
                        barColor={warna}
                        className="mt-2.5"
                      />

                      {terbuka ? (
                        kelompokKk.length === 0 ? (
                          <p className="mt-3 text-[13px] text-muted">
                            {row.aktif
                              ? 'Belum ada warga dengan prioritas ini pada periode ini.'
                              : 'Prioritas ini sedang nonaktif.'}
                          </p>
                        ) : (
                          <div className="mt-3 space-y-2">
                            {kelompokKk.map((kelompok) => {
                              const kunciKk = `${row.kode}::${kelompok.kunci}`
                              const kkDibuka = adaPencarian
                                ? !kkDitutupCari.has(kunciKk)
                                : kkTerbuka.has(kunciKk)
                              const jumlahBerprioritas =
                                jumlahBerprioritasPerKk.get(kunciKk) ?? 0
                              return (
                                <div
                                  key={kelompok.kunci}
                                  className="rounded-lg border border-line-2 bg-surface-warm px-3 py-2.5"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <button
                                      type="button"
                                      aria-expanded={kkDibuka}
                                      onClick={() =>
                                        toggle(
                                          adaPencarian
                                            ? setKkDitutupCari
                                            : setKkTerbuka,
                                          kunciKk,
                                        )
                                      }
                                      className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 text-left"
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
                                        {formatAngka(kelompok.anggota.length)}{' '}
                                        anggota ·{' '}
                                        {formatAngka(jumlahBerprioritas)} dengan
                                        prioritas ini
                                      </span>
                                    </button>
                                    {kelompok.surveyId ? (
                                      <Link
                                        to="/kunjungan-rumah/$id"
                                        params={{ id: kelompok.surveyId }}
                                        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md border border-control bg-surface px-3 py-1.5 text-xs font-semibold text-[var(--color-accent-ink)] transition-colors hover:border-accent hover:bg-accent-light/55"
                                      >
                                        <FileText
                                          size={14}
                                          aria-hidden="true"
                                        />
                                        <span>Lihat formulir</span>
                                      </Link>
                                    ) : null}
                                  </div>

                                  {kkDibuka ? (
                                    <ul className="mt-2 space-y-1">
                                      {kelompok.anggota.map((anggota) => {
                                        const wargaPrioritas =
                                          wargaBerprioritasPerRef?.get(
                                            anggota.ref,
                                          )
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
                                            className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-md border-l-[3px] px-2 py-1.5 text-sm ${
                                              punyaPrioritas
                                                ? 'border-solid bg-surface'
                                                : 'border-transparent'
                                            }`}
                                          >
                                            <span className="flex min-w-0 flex-wrap items-center gap-2">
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
                                                <span className="rounded-full bg-surface-warm px-2 py-0.5 text-[11px] font-semibold text-ink-strong">
                                                  {row.nama}
                                                </span>
                                              ) : null}
                                            </span>
                                            {punyaPrioritas ? (
                                              wargaPrioritas.surveyId ? (
                                                <Link
                                                  to="/kunjungan-rumah/$id"
                                                  params={{
                                                    id: wargaPrioritas.surveyId,
                                                  }}
                                                  className="num inline-flex min-h-8 shrink-0 items-center gap-1 rounded px-1.5 text-xs font-medium text-[var(--color-accent-ink)] hover:bg-accent-light/55 hover:underline"
                                                >
                                                  <FileText
                                                    size={12}
                                                    aria-hidden="true"
                                                  />
                                                  <span>
                                                    Formulir ·{' '}
                                                    {wargaPrioritas.tanggal
                                                      ? fmtDate(
                                                          wargaPrioritas.tanggal,
                                                        )
                                                      : 'Buka'}
                                                  </span>
                                                </Link>
                                              ) : (
                                                <span className="num shrink-0 text-xs text-muted">
                                                  {wargaPrioritas.tanggal
                                                    ? fmtDate(
                                                        wargaPrioritas.tanggal,
                                                      )
                                                    : '—'}
                                                </span>
                                              )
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
                  </div>
                )
              },
            )}
          </div>
        )}
      </SectionCard>
    </div>
  )
}
