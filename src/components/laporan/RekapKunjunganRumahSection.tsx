import { useMemo, useState } from 'react'
import { Printer, RotateCcw } from 'lucide-react'

import { useFasilitas } from '@/hooks/faskes/use-fasilitas'
import {
  NUMBER_FIELDS,
  autoValueOf,
  computeRekap,
  rekapScopeId,
  SASARAN_GROUP_LABELS,
} from '@/lib/laporan/rekap-kunjungan-rumah'
import { useRekapKunjunganRumah } from '@/hooks/laporan/use-rekap-kunjungan-rumah'
import type { RekapField } from '@/hooks/laporan/use-rekap-kunjungan-rumah'
import { useKaderAktif } from '@/hooks/petugas/use-kader-aktif'
import { useToast } from '@/providers/toast'
import { SectionCard } from '@/components/ui/SectionCard'
import { FormField, KelurahanSelect } from '@/components/ui'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { KopBrandRow } from './KopBrandRow'
import { TandaTangan } from './TandaTangan'

interface Props {
  judul?: string
  setJudul?: (v: string) => void
  ttdNama: string
  setTtdNama: (v: string) => void
  ttdJabatan: string
  setTtdJabatan: (v: string) => void
  defaultPeriod?: string
  defaultKel?: string
  defaultPosy?: string
  defaultKader?: string
}

const DEFAULT_MONTH = new Date().toISOString().slice(0, 7)

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'] as const

function scopeParts(scopeId: string): {
  kel: string | null
  posy: string | null
  kader: string | null
} {
  const [kel, posy, kader] = scopeId.split('|')
  return { kel: kel || null, posy: posy || null, kader: kader || null }
}

export function RekapKunjunganRumahSection({
  judul = 'Rekapitulasi Kunjungan Rumah · Kota Pasuruan',
  setJudul,
  ttdNama,
  setTtdNama,
  ttdJabatan,
  setTtdJabatan,
  defaultPeriod,
  defaultKel,
  defaultPosy,
  defaultKader,
}: Props) {
  const toast = useToast()
  const { staff } = useKaderAktif()
  const { opsi: fasilitas } = useFasilitas()

  const [period, setPeriod] = useState(defaultPeriod ?? DEFAULT_MONTH)
  const [kel, setKel] = useState(defaultKel ?? 'all')
  const [posy, setPosy] = useState(defaultPosy ?? 'all')
  const [kader, setKader] = useState(defaultKader ?? 'all')

  const kaderList = useMemo(() => staff.map((s) => s.nama), [staff])

  const { templates, records, getValue, setValue, clearScope } =
    useRekapKunjunganRumah()
  const opsiPosyandu = [
    ...new Set([
      ...fasilitas.filter((f) => f.tipe === 'Posyandu').map((f) => f.nama),
      ...records.map((r) => r.info.posyandu).filter(Boolean),
    ]),
  ]

  const scopeId = rekapScopeId(
    kel === 'all' ? null : kel,
    posy === 'all' ? null : posy,
    kader === 'all' ? null : kader,
  )

  const { rows } = useMemo(
    () =>
      computeRekap(records, templates, {
        month: period,
        ...scopeParts(scopeId),
        staff,
      }),
    [records, templates, period, scopeId, staff],
  )

  const autoByWeek = useMemo(
    () => new Map(rows.map((r) => [r.minggu, r.auto])),
    [rows],
  )

  const effective = (minggu: number, field: RekapField): string => {
    const override = getValue({ scopeId, period }, minggu, field)
    if (typeof override === 'string' && override !== '') return override
    if (field === 'paraf') return ''
    const auto = autoByWeek.get(minggu)
    return auto ? String(autoValueOf(auto, field)) : '0'
  }

  const onCellChange = (minggu: number, field: RekapField, raw: string) => {
    const value = NUMBER_FIELDS.includes(field)
      ? raw.replace(/[^0-9]/g, '')
      : raw
    setValue({ scopeId, period }, minggu, field, value)
  }

  const hasData = rows.length > 0

  return (
    <>
      <SectionCard className="no-print" title="Rekap Kunjungan Rumah">
        <div className="flex flex-wrap items-center gap-2.5 max-md:grid max-md:grid-cols-1">
          <Input
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            aria-label="Periode bulan"
            className="max-w-44 max-md:max-w-none"
          />
          <KelurahanSelect
            value={kel}
            onChange={setKel}
            className="max-w-44 max-md:max-w-none"
          />
          <Select
            value={posy}
            onChange={(e) => setPosy(e.target.value)}
            aria-label="Filter posyandu"
            className="max-w-44 max-md:max-w-none"
          >
            <option value="all">Semua posyandu</option>
            {opsiPosyandu.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
          <Select
            value={kader}
            onChange={(e) => setKader(e.target.value)}
            aria-label="Filter kader"
            className="max-w-52 max-md:max-w-none"
          >
            <option value="all">Semua kader</option>
            {kaderList.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </Select>
          <Button
            size="sm"
            variant="default"
            className="ml-auto max-md:ml-0"
            onClick={() => {
              clearScope({ scopeId, period })
              toast(`Nilai manual ${period} dikembalikan ke otomatis.`)
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Reset manual</span>
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 max-md:grid-cols-1">
          <FormField label="Judul laporan">
            <Input value={judul} onChange={(e) => setJudul?.(e.target.value)} />
          </FormField>
          <FormField label="Nama penanda tangan">
            <Input
              value={ttdNama}
              onChange={(e) => setTtdNama(e.target.value)}
              placeholder="cth. dr. Siti Rahmawati"
            />
          </FormField>
          <FormField label="Jabatan">
            <Input
              value={ttdJabatan}
              onChange={(e) => setTtdJabatan(e.target.value)}
              placeholder="cth. Kepala Puskesmas"
            />
          </FormField>
        </div>

        <div className="mt-4 flex justify-end">
          <Button
            size="sm"
            variant="primary"
            onClick={() => window.print()}
            className="max-md:w-full"
          >
            <Printer size={15} aria-hidden="true" />
            <span>Cetak / PDF</span>
          </Button>
        </div>
      </SectionCard>

      <SectionCard title={`Rekap ${period}`}>
        <div>
          <KopBrandRow className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-line-2 pb-3 print:hidden" />
          <div className="mb-4 text-center">
            <strong className="text-base font-semibold text-ink-strong">
              {judul}
            </strong>
            <div className="mt-1 text-xs text-muted">Periode {period}</div>
          </div>

          {!hasData ? (
            <p className="py-8 text-center text-sm text-muted">
              Belum ada kunjungan pada bulan {period}.
            </p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr>
                    <th
                      rowSpan={2}
                      className="border border-line bg-surface-warm px-2.5 py-2 align-middle font-medium text-muted"
                    >
                      Minggu ke
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-line bg-surface-warm px-2.5 py-2 align-middle font-medium text-muted"
                    >
                      Keluarga dikunjungi
                    </th>
                    <th
                      colSpan={6}
                      className="border border-line bg-surface-warm px-2 py-1.5 font-medium text-muted"
                    >
                      Sasaran dikunjungi
                    </th>
                    <th
                      colSpan={2}
                      className="border border-line bg-surface-warm px-2 py-1.5 font-medium text-muted"
                    >
                      Ibu hamil, nifas, bayi, balita (masalah)
                    </th>
                    <th
                      colSpan={3}
                      className="border border-line bg-surface-warm px-2 py-1.5 font-medium text-muted"
                    >
                      Sekolah, remaja, produktif, lansia (masalah)
                    </th>
                    <th
                      colSpan={2}
                      className="border border-line bg-surface-warm px-2 py-1.5 font-medium text-muted"
                    >
                      Tindak lanjut
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-line bg-surface-warm px-2.5 py-2 align-middle font-medium text-muted"
                    >
                      Paraf Pustu
                    </th>
                  </tr>
                  <tr>
                    {[
                      SASARAN_GROUP_LABELS.ibuHamil,
                      SASARAN_GROUP_LABELS.bersalinNifas,
                      SASARAN_GROUP_LABELS.bayiApras,
                      SASARAN_GROUP_LABELS.sekolahRemaja,
                      SASARAN_GROUP_LABELS.produktif,
                      SASARAN_GROUP_LABELS.lansia,
                    ].map((l) => (
                      <th
                        key={l}
                        className="border border-line bg-surface-warm px-2 py-1.5 font-medium text-muted"
                      >
                        {l}
                      </th>
                    ))}
                    {['Tidak akses layanan', 'Tanda bahaya'].map((l) => (
                      <th
                        key={l}
                        className="border border-line bg-surface-warm px-2 py-1.5 font-medium text-muted"
                      >
                        {l}
                      </th>
                    ))}
                    {[
                      'Tidak ada layanan',
                      'Gejala TBC',
                      'Obat tidak teratur',
                    ].map((l) => (
                      <th
                        key={l}
                        className="border border-line bg-surface-warm px-2 py-1.5 font-medium text-muted"
                      >
                        {l}
                      </th>
                    ))}
                    {['Edukasi', 'Lapor nakes'].map((l) => (
                      <th
                        key={l}
                        className="border border-line bg-surface-warm px-2 py-1.5 font-medium text-muted"
                      >
                        {l}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4, 5].map((minggu) => (
                    <tr key={minggu}>
                      <td className="whitespace-nowrap border border-line px-2.5 py-2 text-center font-semibold text-ink">
                        Minggu {ROMAN[minggu]}
                      </td>
                      {NUMBER_FIELDS.map((field) => (
                        <td
                          key={field}
                          className="border border-line px-1 py-1 text-center"
                        >
                          <input
                            type="text"
                            inputMode="numeric"
                            value={effective(minggu, field)}
                            onChange={(e) =>
                              onCellChange(minggu, field, e.target.value)
                            }
                            className="num w-14 rounded border border-transparent bg-transparent px-1 py-1 text-center text-xs text-ink focus:border-accent focus:bg-surface focus:outline-none"
                            aria-label={`Minggu ${minggu} ${field}`}
                          />
                        </td>
                      ))}
                      <td className="border border-line px-1 py-1">
                        <input
                          type="text"
                          value={effective(minggu, 'paraf')}
                          onChange={(e) =>
                            onCellChange(minggu, 'paraf', e.target.value)
                          }
                          placeholder="-"
                          className="w-24 rounded border border-transparent bg-transparent px-1 py-1 text-center text-xs text-ink focus:border-accent focus:bg-surface focus:outline-none"
                          aria-label={`Minggu ${minggu} paraf`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <TandaTangan
            nama={ttdNama}
            jabatan={ttdJabatan}
            boxClassName="w-72 text-center text-xs"
            namaClassName="mt-8 font-semibold text-ink"
          />
        </div>
      </SectionCard>
    </>
  )
}
