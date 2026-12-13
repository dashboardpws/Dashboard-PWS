import { useMemo } from 'react'
import { X } from 'lucide-react'
import { ChipGroup } from '@/components/ui/ChipGroup'
import { Checkbox } from '@/components/ui/Checkbox'
import type { BarisPrioritas } from '@/lib/prioritas/prioritas'
import { labelPrioritas } from '@/lib/prioritas/prioritas'
import { fieldSasaranAktif } from '@/lib/service/kunjungan-rumah/conditional'
import type { KunjunganRumahTemplates } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'
import {
  IDENTITAS_DARI_ANGGOTA,
  umurDariTglLahir,
} from '@/lib/kunjungan-rumah/store/kunjungan-rumah-reducer'
import type {
  KunjunganRumahAction,
  KunjunganRumahState,
} from '@/lib/kunjungan-rumah/store/kunjungan-rumah-reducer'
import type { PenilaianForm } from '@/lib/kunjungan-rumah/models'
import { fmtDate } from '@/lib/utils'
import { FieldCell } from './FieldCell'
import {
  kelompokkanCentangSasaran,
  kelompokkanIsianSasaran,
  rapikanLabelField,
} from './sasaran-sections'

interface Props {
  p: PenilaianForm
  state: KunjunganRumahState
  templates: KunjunganRumahTemplates
  dispatch: React.Dispatch<KunjunganRumahAction>
  prioritas: readonly BarisPrioritas[]
}

const TBC_SHARED_IDS = new Set([
  'paraf',
  'edukasiNakesMateri',
  'edukasiNakesTanggal',
  'laporNakesTanggal',
  'merokok',
])

// Prioritas spesifik kelompok umur/kondisi disembunyikan di sasaran yang tidak
// relevan agar kader tidak keliru memilih (mis. "Bumil Risti" di Lansia).
function prioritasRelevanUntukSasaran(
  kode: string,
  sasaran: PenilaianForm['sasaran'],
): boolean {
  const norm = kode.trim().toLowerCase()
  if (norm === 'bumil risti')
    return sasaran === 'ibu-hamil' || sasaran === 'bersalin-nifas'
  if (norm === 'balita risti' || norm === 'stunting')
    return sasaran === 'bayi' || sasaran === 'balita'
  return true
}

function spanClass(columns: number | undefined): string {
  if (columns === 3) return 'sm:col-span-2 lg:col-span-3'
  if (columns === 2) return 'sm:col-span-2'
  return ''
}

export function SasaranForm({
  p,
  state,
  templates,
  dispatch,
  prioritas,
}: Props) {
  const tpl = templates.sasaran[p.sasaran]
  const fields = useMemo(
    () =>
      tpl.fields
        .filter((field) => field.active)
        .sort((a, b) => a.order - b.order),
    [tpl.fields],
  )
  const visibleIds = useMemo(
    () => fieldSasaranAktif(fields, p.values, p.checks),
    [fields, p.values, p.checks],
  )
  const visibleFields = useMemo(
    () => fields.filter((field) => visibleIds.has(field.id)),
    [fields, visibleIds],
  )
  const mergedTbc = useMemo(() => {
    if (p.sasaran === 'tbc' || !p.prioritas.includes('TB')) return []
    const ownIds = new Set(fields.map((field) => field.id))
    return templates.sasaran.tbc.fields.filter(
      (field) =>
        field.active &&
        field.section !== 'sasaran:identitas' &&
        !TBC_SHARED_IDS.has(field.id) &&
        !ownIds.has(field.id),
    )
  }, [p.sasaran, p.prioritas, fields, templates.sasaran.tbc.fields])
  const mergedTbcVisible = useMemo(
    () => fieldSasaranAktif(mergedTbc, p.values, p.checks),
    [mergedTbc, p.values, p.checks],
  )

  const renderValue = (field: (typeof fields)[number]) => (
    <div key={field.id} className={spanClass(field.columns)}>
      <FieldCell
        field={field}
        value={p.values[field.id] ?? ''}
        invalid={!!state.invalid[`${p.id}:${field.id}`]}
        onChange={(value) =>
          dispatch({ type: 'SET_VALUE', id: p.id, key: field.id, value })
        }
      />
    </div>
  )

  const renderChecks = (items: typeof fields, isBaha = false) =>
    items.map((field) => (
      <label
        key={field.id}
        className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm text-ink"
      >
        <Checkbox
          checked={p.checks[field.id] ?? false}
          onChange={(event) =>
            dispatch({
              type: 'SET_CHECK',
              id: p.id,
              key: field.id,
              checked: event.target.checked,
            })
          }
          className={
            isBaha && p.checks[field.id] ? '!border-danger-border' : ''
          }
          aria-label={field.label}
        />
        <span>
          {field.label}
          {field.required ? <span className="text-danger"> *</span> : null}
        </span>
      </label>
    ))

  const anggotaIndex = state.anggota.findIndex((a) => a.id === p.anggotaId)
  const anggota = anggotaIndex >= 0 ? state.anggota[anggotaIndex] : undefined

  // Field identitas yang sudah ada di Anggota keluarga (nama, tglLahir, jk,
  // umur) tidak ditampilkan sebagai input ulang saat penilaian terhubung ke
  // anggota, cukup ditampilkan sebagai ringkasan baca-saja.
  const identitas = useMemo(
    () =>
      visibleFields
        .filter(
          (field) =>
            field.section === 'sasaran:identitas' &&
            (!anggota || !IDENTITAS_DARI_ANGGOTA.has(field.id)),
        )
        .map(rapikanLabelField),
    [visibleFields, anggota],
  )

  const { subbagian, sisaBools } = useMemo(() => {
    const kolom = visibleFields.filter(
      (field) => field.section === 'sasaran:kolom',
    )
    const bools = visibleFields.filter(
      (field) => field.section === 'sasaran:bools',
    )
    return kelompokkanIsianSasaran(p.sasaran, kolom, bools, tpl.layoutGroups)
  }, [p.sasaran, visibleFields, tpl.layoutGroups])

  const centang = useMemo(
    () => kelompokkanCentangSasaran(sisaBools),
    [sisaBools],
  )

  const baha = useMemo(
    () =>
      visibleFields
        .filter((field) => field.section === 'sasaran:baha')
        .map(rapikanLabelField),
    [visibleFields],
  )

  const mergedValues = useMemo(
    () =>
      mergedTbc
        .filter(
          (field) =>
            field.section === 'sasaran:kolom' && mergedTbcVisible.has(field.id),
        )
        .map(rapikanLabelField),
    [mergedTbc, mergedTbcVisible],
  )

  const mergedChecks = useMemo(
    () =>
      mergedTbc
        .filter(
          (field) =>
            (field.section === 'sasaran:bools' ||
              field.section === 'sasaran:baha') &&
            mergedTbcVisible.has(field.id),
        )
        .map(rapikanLabelField),
    [mergedTbc, mergedTbcVisible],
  )

  const ringkasanAnggota = useMemo(() => {
    if (!anggota) return []
    const item: Array<{ label: string; value: string; mono?: boolean }> = [
      {
        label: 'Nama',
        value:
          anggota.nama.trim() || `Anggota ${anggotaIndex + 1} (belum diisi)`,
      },
    ]
    if (anggota.nik.trim()) {
      item.push({ label: 'NIK', value: anggota.nik.trim(), mono: true })
    }
    if (anggota.tglLahir) {
      const umur = umurDariTglLahir(anggota.tglLahir)
      item.push({
        label: 'Tanggal lahir',
        value: umur
          ? `${fmtDate(anggota.tglLahir)} (${umur} thn)`
          : fmtDate(anggota.tglLahir),
        mono: true,
      })
    }
    if (anggota.jk) {
      item.push({
        label: 'Jenis kelamin',
        value:
          anggota.jk === 'L'
            ? 'Laki-laki'
            : anggota.jk === 'P'
              ? 'Perempuan'
              : anggota.jk,
      })
    }
    if (anggota.hubKK.trim()) {
      item.push({ label: 'Hubungan KK', value: anggota.hubKK.trim() })
    }
    return item
  }, [anggota, anggotaIndex])

  return (
    <div className="rounded-[8px] border border-accent bg-surface p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-ink-strong">{tpl.label}</h3>
        <button
          type="button"
          onClick={() => dispatch({ type: 'REMOVE_PENILAIAN', id: p.id })}
          className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-muted transition-colors duration-180 hover:bg-surface-2 hover:text-danger"
          aria-label="Hapus penilaian"
        >
          <X size={18} />
        </button>
      </div>

      <div className="grid gap-5">
        {ringkasanAnggota.length > 0 ? (
          <dl className="grid grid-cols-1 gap-x-5 gap-y-2 rounded-[6px] bg-surface-2 px-3.5 py-3 sm:grid-cols-2 lg:grid-cols-4">
            {ringkasanAnggota.map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="text-xs text-muted">{item.label}</dt>
                <dd
                  className={
                    item.mono
                      ? 'num truncate text-sm font-semibold text-ink-strong'
                      : 'truncate text-sm font-semibold text-ink-strong'
                  }
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {identitas.length > 0 ? (
          <section className="grid gap-3">
            <h4 className="text-[13px] font-semibold text-ink-strong">
              {anggota ? 'Identitas tambahan' : 'Identitas'}
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {identitas.map(renderValue)}
            </div>
          </section>
        ) : null}

        {subbagian.map((bagian) => (
          <section
            key={bagian.key}
            className="grid gap-3 border-t border-line pt-4"
          >
            <h4 className="text-[13px] font-semibold text-ink-strong">
              {bagian.title}
            </h4>
            {bagian.fields.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {bagian.fields.map(renderValue)}
              </div>
            ) : null}
            {bagian.subgroups.length > 0 ? (
              <div className="grid gap-3">
                {bagian.subgroups.map((sub) => (
                  <div
                    key={sub.key}
                    className="grid gap-2.5 rounded-[6px] bg-surface-2 px-3.5 py-3"
                  >
                    <span className="text-[13px] font-semibold text-ink-strong">
                      {sub.title}
                    </span>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {sub.fields.map(renderValue)}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
            {bagian.checks.length > 0 ? (
              <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {renderChecks(bagian.checks)}
              </div>
            ) : null}
          </section>
        ))}

        {centang.umum.length > 0 ? (
          <section className="grid gap-2.5 border-t border-line pt-4">
            <h4 className="text-[13px] font-semibold text-ink-strong">
              Kondisi &amp; pelayanan
            </h4>
            <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {renderChecks(centang.umum)}
            </div>
          </section>
        ) : null}

        {centang.imunisasi.length > 0 ? (
          <section className="grid gap-3 border-t border-line pt-4">
            <h4 className="text-[13px] font-semibold text-ink-strong">
              Imunisasi
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {centang.imunisasi.map((usia) => (
                <div
                  key={usia.key}
                  className="grid content-start gap-1.5 rounded-[6px] bg-surface-2 px-3.5 py-3"
                >
                  <span className="text-[13px] font-semibold text-ink-strong">
                    {usia.title}
                  </span>
                  <div className="grid gap-1">{renderChecks(usia.fields)}</div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {centang.pmba.length > 0 ? (
          <section className="grid gap-2.5 border-t border-line pt-4">
            <h4 className="text-[13px] font-semibold text-ink-strong">
              Pemberian Makan Bayi &amp; Anak (PMBA)
            </h4>
            <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {renderChecks(centang.pmba)}
            </div>
          </section>
        ) : null}

        {baha.length > 0 ? (
          <section className="grid gap-2.5 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[13px] font-semibold text-ink-strong">
                Tanda bahaya
              </h4>
              <span className="num text-[13px] text-muted">
                {baha.filter((field) => p.checks[field.id]).length}/
                {baha.length} ada
              </span>
            </div>
            <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
              {renderChecks(baha, true)}
            </div>
          </section>
        ) : null}

        <section className="grid gap-2.5 border-t border-line pt-4">
          <h4 className="text-[13px] font-semibold text-ink-strong">
            Prioritas program
          </h4>
          <ChipGroup
            options={[
              ...new Set([
                ...prioritas
                  .filter(
                    (item) =>
                      item.aktif &&
                      prioritasRelevanUntukSasaran(item.kode, p.sasaran),
                  )
                  .map((item) => item.kode),
                ...p.prioritas,
              ]),
            ].map((kode) => ({
              value: kode,
              label: labelPrioritas(kode, prioritas),
            }))}
            selected={p.prioritas}
            chipProps={{ size: 'sm' }}
            onToggle={(value) =>
              dispatch({ type: 'TOGGLE_PRIORITAS', id: p.id, prio: value })
            }
          />
        </section>

        {mergedTbc.length > 0 ? (
          <section className="grid gap-3 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[13px] font-semibold text-ink-strong">
                Pengendalian Penyakit Menular (TBC)
              </h4>
              <span className="text-[13px] text-muted">
                Prioritas program: TB
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {mergedValues.map(renderValue)}
            </div>
            <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {renderChecks(mergedChecks)}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  )
}
