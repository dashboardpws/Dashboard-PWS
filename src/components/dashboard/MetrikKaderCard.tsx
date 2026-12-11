import { Link } from '@tanstack/react-router'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Pill, ProgressBar, SectionCard, StatCard } from '@/components/ui'
import { SEVERITY_META } from '@/components/dashboard/severity'
import { evaluasiPeringatanTargetKader } from '@/lib/kunjungan-rumah/target-kunjungan'
import type { MetrikKunjunganKader } from '@/lib/kunjungan-rumah/target-kunjungan'
import { fmtDate } from '@/lib/utils'

interface Props {
  metrik: MetrikKunjunganKader
}

/**
 * Kartu ringkasan progres kunjungan rumah milik kader yang sedang login,
 * dibandingkan dengan target tahunan kecamatannya (N rumah/kecamatan/tahun).
 */
export function MetrikKaderCard({ metrik }: Props) {
  const evaluasi = evaluasiPeringatanTargetKader(metrik)
  const tercapai = metrik.tersisa === 0 && metrik.target > 0

  const barColor = tercapai
    ? 'var(--color-status-done-text)'
    : evaluasi.perluNotifikasi && evaluasi.severity === 'critical'
      ? 'var(--color-danger)'
      : evaluasi.perluNotifikasi
        ? 'var(--color-warn)'
        : undefined

  return (
    <SectionCard
      className="mt-4"
      title={`Target Kunjungan Rumah — ${metrik.nama}`}
      sub={`Kec. ${metrik.kecamatan} · ${metrik.fasKes} · Batas waktu ${fmtDate(metrik.deadline)} (${metrik.sisaHari} hari tersisa)`}
      actions={
        <Link
          to="/kunjungan-rumah"
          className="text-xs font-semibold text-accent hover:text-accent-hover"
        >
          Catat kunjungan →
        </Link>
      }
    >
      <div className="grid grid-cols-3 gap-3 max-md:grid-cols-2">
        <StatCard
          caption="Sudah dikunjungi"
          value={metrik.selesai.toLocaleString('id-ID')}
          sub={`${metrik.persenSelesai}% dari target`}
        />
        <StatCard
          caption="Rumah tersisa"
          value={metrik.tersisa.toLocaleString('id-ID')}
          valueClassName={
            evaluasi.perluNotifikasi && evaluasi.severity === 'critical'
              ? 'text-danger!'
              : undefined
          }
          sub={
            tercapai
              ? 'target tahunan tercapai'
              : `${metrik.persenTersisa}% belum dikunjungi`
          }
        />
        <StatCard
          caption={`Target ${metrik.tahun}`}
          value={metrik.target.toLocaleString('id-ID')}
          sub={`target Kec. ${metrik.kecamatan}`}
          className="max-md:col-span-2"
        />
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-xs text-muted">
          <span>Progres tahunan</span>
          <span className="font-semibold text-ink">
            {metrik.selesai.toLocaleString('id-ID')} /{' '}
            {metrik.target.toLocaleString('id-ID')} rumah (
            {metrik.persenSelesai}
            %)
          </span>
        </div>
        <ProgressBar value={metrik.persenSelesai} barColor={barColor} />
      </div>

      {evaluasi.perluNotifikasi ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg px-3 py-2.5 text-xs"
        >
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0 text-danger"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Pill
                variant={SEVERITY_META[evaluasi.severity].variant}
                size="xs"
                bold
              >
                {SEVERITY_META[evaluasi.severity].label}
              </Pill>
              <span className="font-semibold text-ink">{evaluasi.title}</span>
            </div>
            <p className="mt-1 text-muted">{evaluasi.description}</p>
          </div>
        </div>
      ) : tercapai ? (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--color-status-done-border)] bg-[var(--color-status-done-bg)] px-3 py-2 text-xs font-medium text-[var(--color-status-done-text)]">
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>
            Target kunjungan rumah tahun {metrik.tahun} sudah tercapai.
          </span>
        </div>
      ) : null}
    </SectionCard>
  )
}
