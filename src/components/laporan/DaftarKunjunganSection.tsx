import { Fragment, useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, FileText } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import { getAnggotaSubmit } from '@/lib/api/server-fns'
import type { SurveyRow } from '@/lib/api/server-fns'
import { PAGE_SIZE } from '@/lib/constants'
import { cn, fmtDate, formatAngka, formatNamaWilayah } from '@/lib/utils'
import { DataTable } from '@/components/shared'
import { MobileRow, Td, Tr } from '@/components/shared/DataTable'
import { SectionCard, StatusBadge } from '@/components/ui'
import { AnggotaSubmitDetail } from '@/components/laporan/AnggotaSubmitDetail'
import type { AnggotaRingkas } from '@/lib/laporan/anggota-submit'
import { paginate } from '@/lib/laporan/report-shared'

export interface DaftarKunjunganSectionProps {
  rows: SurveyRow[]
  filterKey: string
  memuat?: boolean
}

export function DaftarKunjunganSection({
  rows,
  filterKey,
  memuat = false,
}: DaftarKunjunganSectionProps) {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [bukaId, setBukaId] = useState<string | null>(null)
  const [anggotaCache, setAnggotaCache] = useState<
    Record<string, AnggotaRingkas[]>
  >({})
  const [memuatId, setMemuatId] = useState<string | null>(null)
  const [galatId, setGalatId] = useState<string | null>(null)

  useEffect(() => {
    setPage(1)
    setBukaId(null)
  }, [filterKey])

  useEffect(() => {
    setBukaId(null)
  }, [page])

  const { maxPage, pageClamped, pageRows, info } = paginate(
    rows,
    page,
    PAGE_SIZE,
  )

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

  const bukaFormulir = (id: string) =>
    void navigate({
      to: '/kunjungan-rumah/$id',
      params: { id },
    })

  return (
    <div
      aria-busy={memuat}
      className={cn(memuat && 'opacity-60 transition-opacity')}
    >
      <SectionCard
        className="no-print"
        title="Daftar Kunjungan"
        actions={
          <span className="num text-sm font-medium text-muted">
            {formatAngka(rows.length)} catatan
          </span>
        }
      >
        {rows.length === 0 ? (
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
              { key: 'aksi', label: '', align: 'right' },
            ]}
            rows={pageRows}
            renderRow={(r, i) => {
              const buka = bukaId === r.id
              return (
                <Fragment key={r.id}>
                  {/* Baris hanya memakai onClick pointer; aksesibilitas keyboard ditangani Link dan button di dalamnya agar Enter/Space pada tombol anggota tidak terbajak navigasi. */}
                  <Tr
                    hover
                    className="cursor-pointer"
                    onClick={() => bukaFormulir(r.id)}
                  >
                    <Td className="num text-right">
                      <span className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          aria-label={
                            buka
                              ? 'Tutup anggota keluarga'
                              : 'Lihat anggota keluarga'
                          }
                          aria-expanded={buka}
                          onClick={(e) => {
                            e.stopPropagation()
                            bukaAnggota(r.id)
                          }}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
                        >
                          {buka ? (
                            <ChevronDown size={15} aria-hidden="true" />
                          ) : (
                            <ChevronRight size={15} aria-hidden="true" />
                          )}
                        </button>
                        {(pageClamped - 1) * PAGE_SIZE + i + 1}
                      </span>
                    </Td>
                    <Td className="num whitespace-nowrap">
                      {fmtDate(r.tanggal)}
                    </Td>
                    <Td>
                      <Link
                        to="/kunjungan-rumah/$id"
                        params={{ id: r.id }}
                        onClick={(e) => e.stopPropagation()}
                        className="font-medium text-ink-strong hover:text-[var(--color-accent-ink)] hover:underline"
                      >
                        {r.nama || 'Tanpa warga'}
                      </Link>
                      {(r.nikKk ?? r.nik) ? (
                        <div className="num mt-0.5 text-xs text-muted">
                          NIK {r.nikKk ?? r.nik}
                        </div>
                      ) : null}
                    </Td>
                    <Td className="whitespace-nowrap">
                      {r.kelurahan && r.kelurahan !== '—'
                        ? `Kel. ${formatNamaWilayah(r.kelurahan)}`
                        : '—'}
                    </Td>
                    <Td className="text-muted">{r.petugas}</Td>
                    <Td>
                      <StatusBadge value="Selesai" />
                    </Td>
                    <Td className="text-right">
                      <Link
                        to="/kunjungan-rumah/$id"
                        params={{ id: r.id }}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-control bg-surface px-3 text-xs font-semibold text-ink transition-colors duration-180 hover:border-accent hover:text-[var(--color-accent-ink)]"
                      >
                        <FileText size={13} aria-hidden="true" />
                        <span>Formulir</span>
                      </Link>
                    </Td>
                  </Tr>
                  {buka ? (
                    <Tr hover={false} className="bg-surface-warm">
                      <Td colSpan={7} className="px-4 py-3.5">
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
              const buka = bukaId === r.id
              return (
                <MobileRow
                  key={r.id}
                  className="cursor-pointer transition-colors hover:bg-surface-warm"
                  onClick={() => bukaFormulir(r.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to="/kunjungan-rumah/$id"
                        params={{ id: r.id }}
                        onClick={(e) => e.stopPropagation()}
                        className="text-sm font-semibold text-ink-strong hover:text-[var(--color-accent-ink)] hover:underline"
                      >
                        {r.nama || r.formNama}
                      </Link>
                      <div className="num mt-0.5 text-xs text-muted">
                        {fmtDate(r.tanggal)} · {r.petugas}
                        {r.kelurahan !== '—'
                          ? ` · Kel. ${formatNamaWilayah(r.kelurahan)}`
                          : ''}
                      </div>
                    </div>
                    <StatusBadge value="Selesai" />
                  </div>
                  <div
                    className="mt-2.5 flex items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Link
                      to="/kunjungan-rumah/$id"
                      params={{ id: r.id }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-[6px] border border-control bg-surface px-3 text-xs font-semibold text-[var(--color-accent-ink)] transition-colors hover:border-accent"
                    >
                      <FileText size={14} aria-hidden="true" />
                      <span>Buka formulir</span>
                    </Link>
                    <button
                      type="button"
                      aria-expanded={buka}
                      onClick={() => bukaAnggota(r.id)}
                      className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-[6px] border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-2"
                    >
                      {buka ? (
                        <ChevronDown size={15} aria-hidden="true" />
                      ) : (
                        <ChevronRight size={15} aria-hidden="true" />
                      )}
                      <span>Anggota</span>
                    </button>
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
    </div>
  )
}
