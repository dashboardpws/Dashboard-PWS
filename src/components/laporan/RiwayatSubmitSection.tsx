import { useEffect, useMemo, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { DataTable } from '@/components/shared'
import { MobileRow, Td, Tr } from '@/components/shared/DataTable'
import {
  DateRange,
  KelurahanSelect,
  SectionCard,
  Button,
  Input,
  Select,
} from '@/components/ui'
import { paginate } from '@/lib/laporan/report-shared'
import {
  getDetailSubmit,
  getKunjunganRumah,
  getRiwayatSubmit,
} from '@/lib/api/server-fns'
import type { BarisRiwayatSubmit, JsonNilai } from '@/lib/server/submit.server'
import { KODE_FORM_BAWAAN, PAGE_SIZE } from '@/lib/constants'
import { sanitizeRecord } from '@/lib/kunjungan-rumah/types'
import type { KunjunganRumahRecord } from '@/lib/kunjungan-rumah/types'
import { DetailKunjunganRumahSubmit } from './DetailKunjunganRumahSubmit'
import { formatNilaiJawaban } from '@/lib/survey/format-jawaban'
import { daftarFotoJawaban } from '@/lib/survey/foto-jawaban'
import { fmtDate, formatAngka } from '@/lib/utils'
import { PAGE_SIZE } from '@/lib/constants'
import { useAuth } from '@/providers/auth'

type BarisRiwayat = BarisRiwayatSubmit

interface JawabanSubmit {
  fieldId: string
  nama: string
  label: string
  tipe: string
  urutan: number
  value: JsonNilai
  opsi: Array<{ value: string; label: string | null }>
}

interface Props {
  rows: BarisRiwayat[]
  formList: Array<{ formId: number; nama: string; jumlahSubmit: number }>
  loading: boolean
  error: string | null
  defaultDari?: string
  defaultSampai?: string
  defaultKel?: string
}

function Nik({ nik, nama }: { nik: string | null; nama: string }) {
  if (!nik) return <span className="text-muted">Tanpa warga</span>
  return (
    <div>
      <div className="font-medium text-ink-strong">{nama || 'Tanpa nama'}</div>
      <div className="num mt-0.5 text-xs text-muted">NIK {nik}</div>
    </div>
  )
}

function DetailSubmit({
  surveyId,
  onClose,
}: {
  surveyId: string
  onClose: () => void
}) {
  const [data, setData] = useState<{
    row: {
      formNama: string
      formVersion: number
      tanggal: string
      petugas: string
    } | null
    answers: JawabanSubmit[]
    isKunjunganRumah: boolean
    kunjunganRumah: KunjunganRumahRecord | null
  } | null>(null)
  const [busy, setBusy] = useState(true)
  const [gagal, setGagal] = useState<string | null>(null)

  const diminta = useRef(surveyId)
  diminta.current = surveyId

  useEffect(() => {
    setBusy(true)
    setGagal(null)
    setData(null)
    void (async () => {
      try {
        const hasil = await getDetailSubmit({ data: { surveyId } })
        if (diminta.current !== surveyId) return
        const isKunjunganRumah =
          hasil.row?.formKode === KODE_FORM_BAWAAN.kunjunganRumah
        const rawRecord = isKunjunganRumah
          ? await getKunjunganRumah({ data: { id: surveyId } })
          : null
        if (diminta.current !== surveyId) return
        setData({
          ...hasil,
          isKunjunganRumah,
          kunjunganRumah: rawRecord ? sanitizeRecord(rawRecord) : null,
        })
      } catch (err) {
        if (diminta.current !== surveyId) return
        setGagal(
          err instanceof Error ? err.message : 'Gagal memuat jawaban formulir.',
        )
      } finally {
        if (diminta.current === surveyId) setBusy(false)
      }
    })()
  }, [surveyId])

  return (
    <SectionCard
      title={data ? (data.row?.formNama ?? 'Detail Jawaban') : 'Detail Jawaban'}
      sub={
        data?.row
          ? `${fmtDate(data.row.tanggal)} · Petugas ${data.row.petugas}`
          : undefined
      }
      actions={
        <Button size="sm" variant="default" onClick={onClose}>
          Tutup
        </Button>
      }
    >
      {busy ? (
        <p className="flex items-center gap-2 py-4 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Memuat jawaban...</span>
        </p>
      ) : gagal ? (
        <p className="text-sm font-medium text-danger">{gagal}</p>
      ) : data?.isKunjunganRumah ? (
        data.kunjunganRumah ? (
          <DetailKunjunganRumahSubmit record={data.kunjunganRumah} />
        ) : (
          <p className="py-4 text-sm text-muted">
            Data kunjungan rumah tidak ditemukan pada catatan ini.
          </p>
        )
      ) : data && data.answers.length > 0 ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {data.answers.map((a) => {
            const hasil = formatNilaiJawaban({
              tipe: a.tipe,
              value: a.value,
              opsi: a.opsi,
            })
            return (
              <div
                key={a.fieldId}
                className="rounded-[6px] border border-line-2 bg-surface-warm px-3.5 py-2.5"
              >
                <div className="text-xs font-medium text-muted">{a.label}</div>
                <div className="mt-1 text-sm font-medium text-ink-strong">
                  {hasil.kosong ? (
                    <span className="font-normal text-muted">Belum diisi</span>
                  ) : (
                    hasil.teks
                  )}
                </div>
                {a.tipe === 'image' && !hasil.kosong ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {daftarFotoJawaban(a.value).map((foto, index) =>
                      foto.url ? (
                        <a
                          key={foto.path ?? index}
                          href={foto.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <img
                            src={foto.url}
                            alt={foto.name || `Foto ${index + 1}`}
                            className="h-20 w-20 rounded-lg border border-line bg-surface-2 object-cover"
                          />
                        </a>
                      ) : null,
                    )}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      ) : (
        <p className="py-4 text-sm text-muted">
          Tidak ada jawaban tersimpan pada catatan ini.
        </p>
      )}
    </SectionCard>
  )
}

export function RiwayatSubmitSection({
  rows,
  formList,
  loading,
  error,
  defaultDari,
  defaultSampai,
  defaultKel,
}: Props) {
  const { user } = useAuth()
  const [formId, setFormId] = useState<number | 'all'>('all')
  const [cari, setCari] = useState('')
  const [page, setPage] = useState(1)
  const [terbuka, setTerbuka] = useState<string | null>(null)
  const [dari, setDari] = useState(defaultDari ?? '2026-01-01')
  const [sampai, setSampai] = useState(defaultSampai ?? '2026-12-31')
  const [kel, setKel] = useState(defaultKel ?? 'all')

  const [terfilter, setTerfilter] = useState<BarisRiwayat[]>(rows)
  const [gagalMuat, setGagalMuat] = useState<string | null>(null)

  const dimintaForm = useRef(formId)
  dimintaForm.current = formId

  useEffect(() => {
    if (defaultDari) setDari(defaultDari)
  }, [defaultDari])
  useEffect(() => {
    if (defaultSampai) setSampai(defaultSampai)
  }, [defaultSampai])
  useEffect(() => {
    if (defaultKel) setKel(defaultKel)
  }, [defaultKel])

  useEffect(() => {
    if (formId === 'all') {
      setTerfilter(rows)
      return
    }
    void (async () => {
      try {
        const hasil = await getRiwayatSubmit({ data: { formId } })
        if (dimintaForm.current !== formId) return
        setTerfilter(hasil)
        setGagalMuat(null)
      } catch (err) {
        if (dimintaForm.current !== formId) return
        setTerfilter([])
        setGagalMuat(
          err instanceof Error ? err.message : 'Gagal memuat riwayat formulir.',
        )
      }
    })()
  }, [formId, rows])

  const hasil = useMemo(() => {
    const q = cari.trim().toLowerCase()
    let filtered = terfilter

    filtered = filtered.filter((r) => r.tanggal >= dari && r.tanggal <= sampai)

    if (kel !== 'all') {
      filtered = filtered.filter((r) => r.kelurahan === kel)
    }

    if (!q) return filtered
    return filtered.filter(
      (r) =>
        r.nama.toLowerCase().includes(q) ||
        r.formNama.toLowerCase().includes(q) ||
        (r.nik ?? '').includes(q) ||
        (r.nikKk ?? '').includes(q) ||
        r.petugas.toLowerCase().includes(q),
    )
  }, [terfilter, cari, dari, sampai, kel])

  const { maxPage, pageClamped, pageRows, info } = paginate(
    hasil,
    page,
    PAGE_SIZE,
  )

  return (
    <>
      <div className="no-print mt-4 flex flex-wrap items-center gap-2.5 max-md:grid max-md:grid-cols-1">
        <DateRange
          dari={dari}
          sampai={sampai}
          onDari={setDari}
          onSampai={setSampai}
        />
        {user?.isAdmin ? (
          <KelurahanSelect
            value={kel}
            onChange={setKel}
            className="max-w-48 max-md:max-w-none"
          />
        ) : null}
        <Select
          value={String(formId)}
          onChange={(e) => {
            setFormId(e.target.value === 'all' ? 'all' : Number(e.target.value))
            setPage(1)
          }}
          aria-label="Filter formulir"
          className="max-w-56 max-md:max-w-none"
        >
          <option value="all">Semua formulir</option>
          {formList.map((f) => (
            <option key={f.formId} value={f.formId}>
              {f.nama} ({f.jumlahSubmit})
            </option>
          ))}
        </Select>
        <Input
          value={cari}
          onChange={(e) => {
            setCari(e.target.value)
            setPage(1)
          }}
          placeholder="Cari nama, NIK, atau petugas…"
          aria-label="Cari riwayat"
          className="max-w-60 max-md:max-w-none"
        />
        <span className="num ml-auto text-sm font-medium text-muted max-md:ml-0">
          {formatAngka(hasil.length)} catatan
        </span>
      </div>

      {terbuka ? (
        <DetailSubmit surveyId={terbuka} onClose={() => setTerbuka(null)} />
      ) : null}

      <div className="no-print mt-4">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted">
            Memuat riwayat formulir…
          </p>
        ) : (error ?? gagalMuat) ? (
          <p className="py-8 text-center text-sm font-medium text-danger">
            {error ?? gagalMuat}
          </p>
        ) : hasil.length === 0 ? (
          <div className="rounded-xl border border-dashed border-control bg-surface-warm py-8 text-center text-sm text-muted">
            Belum ada catatan formulir untuk filter ini.
          </div>
        ) : (
          <DataTable
            columns={[
              { key: 'tgl', label: 'Tanggal' },
              { key: 'form', label: 'Formulir' },
              { key: 'warga', label: 'Warga' },
              { key: 'petugas', label: 'Petugas' },
              { key: 'jml', label: 'Jawaban', align: 'right' },
              { key: 'aksi', label: '', align: 'right' },
            ]}
            rows={pageRows}
            renderRow={(r) => (
              <Tr key={r.id}>
                <Td className="num whitespace-nowrap">{fmtDate(r.tanggal)}</Td>
                <Td>
                  <div className="font-medium text-ink-strong">
                    {r.formNama}
                  </div>
                  <div className="mt-0.5 text-[13px] text-muted">
                    Versi {r.formVersion}
                  </div>
                </Td>
                <Td>
                  <Nik nik={r.nikKk ?? r.nik} nama={r.nama} />
                </Td>
                <Td className="text-muted">{r.petugas}</Td>
                <Td className="num text-right text-ink">{r.jumlahJawaban}</Td>
                <Td className="text-right">
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => setTerbuka(r.id)}
                  >
                    Lihat
                  </Button>
                </Td>
              </Tr>
            )}
            renderMobileRow={(r) => (
              <MobileRow key={r.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink-strong">
                      {r.formNama}
                    </div>
                    <div className="mt-0.5 text-[13px] text-muted">
                      {r.nama || 'Tanpa warga'} · {fmtDate(r.tanggal)}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => setTerbuka(r.id)}
                  >
                    Lihat
                  </Button>
                </div>
                <div className="mt-1.5 text-[13px] text-muted">
                  Petugas: {r.petugas} · {r.jumlahJawaban} jawaban
                </div>
              </MobileRow>
            )}
            info={info}
            page={pageClamped}
            canPrev={pageClamped > 1}
            canNext={pageClamped < maxPage}
            onPrev={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(maxPage, p + 1))}
          />
        )}
      </div>
    </>
  )
}
