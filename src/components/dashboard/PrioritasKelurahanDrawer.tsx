import { useMemo } from 'react'
import { X } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { DonutChart } from '@mantine/charts'
import { useOverlayClose } from '@/hooks/use-overlay-close'
import {
  PrioritasAktifToggle,
  useTogglePrioritasAktif,
} from '@/components/shared/PrioritasAktifToggle'
import { ProgressBar } from '@/components/ui'
import { cn, fmtDate, formatAngka, formatNamaWilayah } from '@/lib/utils'
import type { PrioritasKelurahan } from '@/lib/dashboard/prioritas-kelurahan'

interface Props {
  kelurahan: string
  data: PrioritasKelurahan | null
  onClose: () => void
}

const WARNA_PRIORITAS: Record<string, string> = {
  ODGJ: 'var(--color-chip-prio-odgj-text)',
  'Bumil Risti': 'var(--color-chip-prio-bumil-text)',
  'Balita Risti': 'var(--color-chip-prio-balita-text)',
  TB: 'var(--color-chip-prio-tb-text)',
  Stunting: 'var(--color-chip-prio-stunt-text)',
}

const WARNA_TANPA_PRIORITAS = 'var(--color-muted)'
const WARNA_BELUM_DIKUNJUNGI = 'var(--color-line)'

function colorPrioritas(kode: string): string {
  return WARNA_PRIORITAS[kode] ?? 'var(--color-chart)'
}

function Ringkasan({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface-warm p-3.5">
      <div className="text-[13px] font-medium text-muted">{label}</div>
      <div className="num mt-1 text-2xl font-semibold text-ink-strong">
        {formatAngka(value)}
      </div>
    </div>
  )
}

function IsiPrioritasKelurahan({ data }: { data: PrioritasKelurahan }) {
  const { pendingKode, toggle } = useTogglePrioritasAktif()

  const chart = useMemo(() => {
    const segmen = data.prioritas
      .filter((row) => row.aktif && row.jumlah > 0)
      .map((row) => ({
        name: row.nama,
        value: row.jumlah,
        color: colorPrioritas(row.kode),
      }))
    if (data.tanpaPrioritas > 0) {
      segmen.push({
        name: 'Tanpa prioritas',
        value: data.tanpaPrioritas,
        color: WARNA_TANPA_PRIORITAS,
      })
    }
    if (data.belumDikunjungi > 0) {
      segmen.push({
        name: 'Belum dikunjungi',
        value: data.belumDikunjungi,
        color: WARNA_BELUM_DIKUNJUNGI,
      })
    }
    return segmen
  }, [data])

  const totalChart = chart.reduce((sum, item) => sum + item.value, 0)
  const kosong = chart.length === 0

  return (
    <>
      <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-2">
        <Ringkasan label="Total warga" value={data.total} />
        <Ringkasan label="Sudah dikunjungi" value={data.dikunjungi} />
        <Ringkasan label="Belum dikunjungi" value={data.belumDikunjungi} />
        <Ringkasan label="Punya prioritas" value={data.denganPrioritas} />
        <Ringkasan label="Tanpa prioritas" value={data.tanpaPrioritas} />
      </div>

      <h3 className="mt-6 text-base font-semibold text-ink-strong">
        Komposisi prioritas
      </h3>
      {kosong ? (
        <p className="mt-2 rounded-xl border border-dashed border-control bg-surface-warm px-4 py-6 text-center text-sm text-muted">
          Belum ada warga atau catatan kunjungan di kelurahan ini.
        </p>
      ) : (
        <div className="mt-3 flex flex-col items-center gap-6 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center">
          <div className="shrink-0">
            <DonutChart
              data={chart}
              size={160}
              thickness={14}
              withLabels={false}
              chartLabel={formatAngka(totalChart)}
              valueFormatter={(value) => `${formatAngka(value)} warga`}
              tooltipDataSource="segment"
            />
          </div>
          <ul className="w-full divide-y divide-line-2">
            {chart.map((item) => (
              <li
                key={item.name}
                className="flex items-center gap-2.5 py-2 text-sm"
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: item.color }}
                />
                <span className="min-w-0 flex-1 truncate text-ink">
                  {item.name}
                </span>
                <span className="num font-semibold text-ink-strong">
                  {formatAngka(item.value)}
                </span>
                <span className="text-[13px] text-muted">warga</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <h3 className="mt-6 text-base font-semibold text-ink-strong">
        Rincian per prioritas
      </h3>
      <div className="mt-3 space-y-3">
        {data.prioritas.length === 0 ? (
          <p className="text-sm text-muted">Belum ada prioritas.</p>
        ) : (
          data.prioritas.map((row) => (
            <div
              key={row.kode}
              className={cn(
                'rounded-xl border border-line p-4 transition-colors',
                row.aktif ? 'bg-surface' : 'bg-surface-warm',
              )}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div
                  className={cn(
                    'flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-2',
                    !row.aktif && 'opacity-50 grayscale',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: colorPrioritas(row.kode) }}
                    />
                    <span className="text-sm font-semibold text-ink-strong">
                      {row.nama}
                    </span>
                  </div>
                  <span className="num text-sm text-muted">
                    <strong className="text-ink-strong">{row.pct}%</strong> ·{' '}
                    {formatAngka(row.jumlah)} warga
                  </span>
                </div>
                <PrioritasAktifToggle
                  kode={row.kode}
                  nama={row.nama}
                  aktif={row.aktif}
                  terdaftar={row.terdaftar}
                  disabled={pendingKode === row.kode}
                  onToggle={(aktif) => void toggle(row.kode, row.nama, aktif)}
                />
              </div>
              <div className={cn(!row.aktif && 'opacity-50 grayscale')}>
                <ProgressBar
                  value={row.pct}
                  barColor={colorPrioritas(row.kode)}
                  className="mt-2.5"
                />
                {row.warga.length === 0 ? (
                  <p className="mt-2.5 text-[13px] text-muted">
                    {row.aktif
                      ? 'Belum ada warga dengan prioritas ini.'
                      : 'Prioritas ini sedang nonaktif.'}
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-line-2">
                    {row.warga.map((w, i) => (
                      <li
                        key={`${w.ref}-${i}`}
                        className="flex flex-wrap items-baseline justify-between gap-x-2 py-2 text-sm"
                      >
                        <Link
                          to="/sasaran/$ref"
                          params={{ ref: w.ref }}
                          className="font-medium text-accent hover:underline"
                        >
                          {w.nama}
                        </Link>
                        <span className="num text-[13px] text-muted">
                          {w.tanggal ? fmtDate(w.tanggal) : '—'}
                        </span>
                      </li>
                    ))}
                    {row.wargaLainnya > 0 ? (
                      <li className="pt-2 text-[13px] text-muted">
                        +{formatAngka(row.wargaLainnya)} warga lainnya
                      </li>
                    ) : null}
                  </ul>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  )
}

export function PrioritasKelurahanDrawer({ kelurahan, data, onClose }: Props) {
  useOverlayClose(true, onClose)

  const namaKelurahan = formatNamaWilayah(data?.kelurahan ?? kelurahan)

  return (
    <div className="fixed inset-0 z-40" role="presentation">
      <button
        type="button"
        aria-label={`Tutup prioritas Kelurahan ${namaKelurahan}`}
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Prioritas Kelurahan ${namaKelurahan}`}
        className="absolute inset-y-0 right-0 flex w-full max-w-2xl flex-col overflow-hidden border-l border-line bg-surface shadow-[0_12px_32px_rgba(16,23,20,0.16)]"
      >
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <h2 className="text-lg font-semibold text-ink-strong">
            Kelurahan {namaKelurahan}
          </h2>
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
          {!data ? (
            // Kelurahan bisa muncul di kartu cakupan dari data_warga_import
            // meski belum punya baris di data_warga, jadi tampilkan state kosong.
            <p className="rounded-xl border border-dashed border-control bg-surface-warm px-4 py-10 text-center text-sm text-muted">
              Belum ada Data Warga
            </p>
          ) : (
            <IsiPrioritasKelurahan data={data} />
          )}
        </div>
      </section>
    </div>
  )
}
