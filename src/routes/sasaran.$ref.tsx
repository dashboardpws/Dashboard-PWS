import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Skeleton } from '@mantine/core'
import { getSasaranDetail } from '@/lib/api/server-fns'
import { requireAuth } from '@/lib/auth/auth'
import { fmtDate, formatNamaWilayah } from '@/lib/utils'
import { DetailHeader, InfoPanel, Timeline } from '@/components/shared'
import { SectionCard, Button, StatusBadge } from '@/components/ui'

export const Route = createFileRoute('/sasaran/$ref')({
  beforeLoad: requireAuth,
  loader: async ({ params }) =>
    await getSasaranDetail({ data: { ref: params.ref } }),
  pendingComponent: SasaranDetailPending,
  component: SasaranDetail,
})

function SasaranDetailPending() {
  return (
    <>
      <DetailHeader
        breadcrumb={[
          { label: 'Dashboard', href: '/' },
          { label: 'Laporan', href: '/laporan' },
          { label: 'Memuat…' },
        ]}
        title="Detail Warga"
      />

      <div className="mt-5 grid grid-cols-2 gap-4 max-md:grid-cols-1">
        <SectionCard title="Identitas Warga" className="mt-0!">
          <div className="grid gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} height={24} radius="sm" />
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Ringkasan Pemeriksaan" className="mt-0!">
          <div className="grid gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={24} radius="sm" />
            ))}
          </div>
        </SectionCard>
      </div>
    </>
  )
}

function SasaranDetail() {
  const navigate = useNavigate()
  const { warga: row, surveys, pemeriksaan } = Route.useLoaderData()

  if (!row) {
    return (
      <>
        <DetailHeader
          onBack={() =>
            navigate({ to: '/laporan', search: { section: 'sasaran' } })
          }
          title="Warga tidak ditemukan"
        />
        <div className="mt-5 rounded-xl border border-line bg-surface-warm p-6 text-center">
          <p className="text-base font-semibold text-ink-strong">
            Data warga tidak tersedia atau sudah dihapus.
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              onClick={() =>
                navigate({ to: '/laporan', search: { section: 'sasaran' } })
              }
            >
              Kembali ke Laporan
            </Button>
          </div>
        </div>
      </>
    )
  }

  const status = surveys.length > 0 ? 'Sudah' : 'Belum'
  const namaWarga = row.nama_art.trim() || 'Tanpa nama'
  const namaKelurahan = formatNamaWilayah(row.kelurahan)

  const note =
    status === 'Belum'
      ? {
          cls: 'border-[var(--color-status-belum-border)] bg-[var(--color-status-belum-bg)] text-[var(--color-status-belum-text)]',
          title: 'Belum pernah dikunjungi.',
          desc: 'Catat pemeriksaan melalui menu Kunjungan Rumah.',
        }
      : {
          cls: 'border-[var(--color-status-done-border)] bg-[var(--color-status-done-bg)] text-[var(--color-status-done-text)]',
          title: 'Sudah dikunjungi.',
          desc: `${surveys.length} kunjungan tercatat.`,
        }

  return (
    <>
      <DetailHeader
        breadcrumb={[
          { label: 'Dashboard', href: '/' },
          { label: 'Laporan', href: '/laporan' },
          { label: namaWarga },
        ]}
        onBack={() =>
          navigate({ to: '/laporan', search: { section: 'sasaran' } })
        }
        title={namaWarga}
        meta={`NIK ${row.nik} · Kel. ${namaKelurahan}`}
        actions={<StatusBadge value={status} size="md" />}
      />

      {row.needsUpdate ? (
        <div className="mt-4 rounded-xl border border-warn-border bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          NIK masih sementara. Perbarui NIK asli sebelum menyimpan kunjungan
          rumah baru.
        </div>
      ) : null}

      <div
        className={`no-print mt-4 rounded-xl border px-4 py-3 text-sm ${note.cls}`}
      >
        <strong>{note.title}</strong> <span>{note.desc}</span>
      </div>

      <div className="mt-5 grid grid-cols-2 items-start gap-4 max-md:grid-cols-1">
        <SectionCard title="Identitas Warga" className="mt-0!">
          <InfoPanel
            columns={1}
            fields={[
              { label: 'Nama', value: namaWarga },
              { label: 'NIK', value: row.nik },
              { label: 'Nama KK', value: row.nama_kk || '—' },
              { label: 'Kelurahan', value: `Kel. ${namaKelurahan}` },
              { label: 'Kecamatan', value: formatNamaWilayah(row.kecamatan) },
              {
                label: 'Alamat',
                value: `${row.alamat} · RT ${row.rt}/RW ${row.rw}`,
              },
              { label: 'Tanggal lahir', value: fmtDate(row.tgl_lahir) },
            ]}
          />
        </SectionCard>

        <SectionCard title="Ringkasan Pemeriksaan" className="mt-0!">
          <InfoPanel
            columns={1}
            fields={[
              {
                label: 'Status',
                value: <StatusBadge value={status} />,
              },
              { label: 'Jumlah kunjungan', value: `${surveys.length}×` },
              {
                label: 'Terakhir dikunjungi',
                value: surveys[0] ? fmtDate(surveys[0].tanggal) : '—',
              },
            ]}
          />

          <div className="mt-5 border-t border-line pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <strong className="text-sm font-semibold text-ink-strong">
                Hasil pemeriksaan terakhir
              </strong>
              <span className="num text-[13px] text-muted">
                {pemeriksaan.tanggal
                  ? fmtDate(pemeriksaan.tanggal)
                  : 'Belum ada'}
                {pemeriksaan.petugas ? ` · ${pemeriksaan.petugas}` : ''}
              </span>
            </div>
            {pemeriksaan.item.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                Belum ada hasil pemeriksaan tercatat.
              </p>
            ) : (
              <div className="mt-3 grid gap-3">
                {pemeriksaan.item.map((item, index) => (
                  <div
                    key={`${item.sasaran}-${index}`}
                    className="rounded-lg border border-line bg-surface-warm p-3.5"
                  >
                    <strong className="text-sm font-semibold text-ink-strong">
                      {item.label}
                    </strong>
                    {item.nilai.length > 0 ? (
                      <dl className="mt-2.5 grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                        {item.nilai.map((nilai) => (
                          <div key={nilai.label} className="min-w-0">
                            <dt className="text-xs text-muted">
                              {nilai.label}
                            </dt>
                            <dd className="break-words text-sm font-medium text-ink">
                              {nilai.kind === 'date'
                                ? fmtDate(nilai.value)
                                : nilai.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                    {item.indikator.length > 0 ? (
                      <div className="mt-2.5 text-[13px] text-ink">
                        <span className="font-semibold">Indikator: </span>
                        {item.indikator.join(', ')}
                      </div>
                    ) : null}
                    {item.tandaBahaya.length > 0 ? (
                      <div className="mt-2 text-[13px] text-danger">
                        <span className="font-semibold">Tanda bahaya: </span>
                        {item.tandaBahaya.join(', ')}
                      </div>
                    ) : null}
                    {item.prioritas.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {item.prioritas.map((prioritas) => (
                          <StatusBadge key={prioritas} value={prioritas} />
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Riwayat Kunjungan"
        actions={
          <Link
            to="/kunjungan-rumah"
            className="inline-flex min-h-10 items-center rounded-lg border border-control bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
          >
            Catat kunjungan baru
          </Link>
        }
      >
        {surveys.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            Belum ada kunjungan tercatat untuk warga ini.
          </p>
        ) : (
          <Timeline
            items={surveys.map((s) => ({
              date: fmtDate(s.tanggal),
              title: 'Kunjungan Rumah selesai',
              description: `Petugas: ${s.petugas}`,
              done: true,
            }))}
          />
        )}
      </SectionCard>
    </>
  )
}
