import { memo, useCallback, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Button,
  Checkbox,
  DropZone,
  Input,
  RadioCard,
  Select,
  Textarea,
  FormField,
  FieldHint,
} from '@/components/ui'
import {
  CLASS_COL_SPAN,
  kolomGroupDefault,
  opsiKolomTerstruktur,
  susunBarisGroup,
} from '@/lib/form-builder/group-columns'
import type { GroupColumnDefinition } from '@/lib/form-builder/group-columns'
import {
  SUMBER_CARI_WARGA,
  cariSumber,
  opsiEnum,
} from '@/lib/service/form-builder/sumber-opsi'
import { daftarFotoJawaban, tambahFotoJawaban } from '@/lib/survey/foto-jawaban'
import { FieldCariWarga } from './FieldCariWarga'
import type { FieldRuntime } from '@/lib/server/survey/form-runtime.server'
import type { SasaranSuggestion } from '@/lib/kunjungan-rumah/sasaran/warga-row'
import { cn } from '@/lib/utils'
import { daftarTeks, teksNilai } from '@/lib/survey/format-jawaban'
import { useAuth } from '@/providers/auth'

export function fieldAnchorId(fieldId: string): string {
  return `field-${fieldId}`
}

export interface DynamicFieldProps {
  field: FieldRuntime
  formId?: number
  value: unknown
  onChange: (value: unknown) => void
  invalid?: boolean
  onWargaDipilih?: (row: SasaranSuggestion, nilai: string) => void
  readOnly?: boolean
}

interface OpsiTampil {
  value: string
  label: string
}

function opsiTampil(field: FieldRuntime): OpsiTampil[] {
  if (field.opsiDinamis !== null) {
    return field.opsiDinamis.map((o) => ({ value: o.value, label: o.label }))
  }
  return field.opsi
    .filter((o) => o.aktif !== false)
    .map((o) => ({ value: o.value, label: o.label ?? o.value }))
}

function angkaNilai(value: unknown): number | '' {
  return typeof value === 'number' && Number.isFinite(value) ? value : ''
}

function jumlahKolom(field: FieldRuntime): number {
  const n = field.jumlahKolom
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) return 1
  return n
}

type NilaiCellGroup = string | number | boolean | string[] | null
type BarisGroup = Record<string, NilaiCellGroup>

function kolomCheckboxTunggal(column: GroupColumnDefinition): boolean {
  if (column.type !== 'checkbox') return false
  if (column.optionSourceType) return false
  return (
    opsiKolomTerstruktur(column).filter((o) => o.aktif !== false).length === 0
  )
}

function buatBarisKosong(
  kolomGroup: readonly GroupColumnDefinition[],
): BarisGroup {
  const kosong: BarisGroup = {}
  for (const column of kolomGroup) {
    kosong[column.key] = kolomCheckboxTunggal(column)
      ? false
      : column.type === 'checkbox'
        ? []
        : ''
  }
  return kosong
}

function barisTerisi(baris: BarisGroup): boolean {
  return Object.values(baris).some((v) => {
    if (Array.isArray(v)) return v.length > 0
    return v !== '' && v !== null && v !== false
  })
}

function kolomKeFieldRuntime(
  parentFieldId: string,
  barisKe: number,
  column: GroupColumnDefinition,
): FieldRuntime {
  const opsiTerstruktur = opsiKolomTerstruktur(column).map((o, urutan) => ({
    value: o.value,
    label: o.label || o.value,
    urutan,
    aktif: o.aktif ?? true,
  }))
  const sourceType = column.optionSourceType ?? null
  const sourceKey = column.optionSourceKey ?? null
  const source = cariSumber(sourceType, sourceKey)
  const opsiDinamis =
    column.opsiDinamis !== undefined
      ? column.opsiDinamis
      : source && !source.perluServer
        ? (opsiEnum(source.key)?.map((o) => ({
            value: o.value,
            label: o.label,
          })) ?? null)
        : null

  return {
    id: `${parentFieldId}-${barisKe}-${column.key}`,
    nama: column.key,
    label: column.label,
    tipe: column.type,
    deskripsi: column.description ?? null,
    placeholder: column.placeholder ?? null,
    wajib: column.required === true,
    urutan: 0,
    jumlahKolom: null,
    groupColumns: [],
    aktif: column.active !== false,
    opsi: opsiTerstruktur,
    opsiDinamis,
    sumberOpsiTidakDikenali: Boolean(sourceType && !source),
    sumberOpsiLabel: source?.label ?? null,
    cariWarga:
      sourceType === SUMBER_CARI_WARGA ? (source?.kolom ?? null) : null,
  }
}

function barisGroup(value: unknown): BarisGroup[] {
  if (!Array.isArray(value)) return []
  const keluar: BarisGroup[] = []
  for (const item of value) {
    if (typeof item !== 'object' || item === null || Array.isArray(item))
      continue
    const baris: BarisGroup = {}
    for (const [kunci, isi] of Object.entries(
      item as Record<string, unknown>,
    )) {
      if (
        typeof isi === 'string' ||
        typeof isi === 'number' ||
        typeof isi === 'boolean' ||
        isi === null ||
        (Array.isArray(isi) && isi.every((v) => typeof v === 'string'))
      )
        baris[kunci] = isi
    }
    keluar.push(baris)
  }
  return keluar
}

// Tidak memakai FormField (<label>) karena RadioCard juga <label> dan HTML melarang <label> bersarang.
function LabelBlok(props: {
  label: string
  required: boolean
  hint?: string | null
  error?: string | null
  invalid?: boolean
  children: React.ReactNode
}) {
  const { label, required, hint, error, invalid, children } = props
  return (
    <div className="grid gap-1.5">
      <span className="flex items-start gap-1 text-xs font-semibold text-ink">
        <span>
          {label}
          {required ? <span className="text-danger"> *</span> : null}
        </span>
        {hint ? <FieldHint text={hint} /> : null}
      </span>
      {children}
      {error ? (
        <span
          role="alert"
          className={cn(
            'text-[11px] font-semibold text-danger',
            !invalid && 'hidden',
          )}
        >
          {error}
        </span>
      ) : null}
    </div>
  )
}

const pesanSumberTidakDikenali =
  'Sumber pilihan untuk pertanyaan ini tidak dikenali atau kosong, jadi daftar jawabannya tidak bisa ditampilkan. Perbaiki di Kelola.'

function PeringatanOpsi({ pesan }: { pesan: string }) {
  return (
    <p className="rounded-lg border border-danger-border bg-danger-soft px-3 py-2 text-[11px] font-semibold text-danger">
      {pesan}
    </p>
  )
}

function CatatanOpsiKosong({
  formId,
  sumberOpsiLabel,
}: {
  formId?: number
  sumberOpsiLabel?: string | null
}) {
  const { user } = useAuth()
  if (sumberOpsiLabel) {
    return (
      <div className="rounded-[6px] border border-dashed border-line bg-surface-2 px-3 py-2 text-xs text-muted">
        Pilihan diambil otomatis dari {sumberOpsiLabel} saat form diisi.
      </div>
    )
  }
  if (!user?.isAdmin) {
    return (
      <div className="rounded-[6px] border border-dashed border-line bg-surface-2 px-3 py-2 text-xs text-muted">
        Belum ada pilihan tersedia. Hubungi admin untuk menambahkan opsi.
      </div>
    )
  }

  return (
    <div className="rounded-[6px] border border-dashed border-line bg-surface-2 px-3 py-2 text-xs text-muted">
      {formId ? (
        <Link
          to="/kelola/form-builder/$formId"
          params={{ formId: String(formId) }}
          className="font-medium text-[var(--color-accent-ink)] underline underline-offset-2 transition-colors duration-180 hover:text-accent"
        >
          Tambahkan di menu Kelola terlebih dahulu
        </Link>
      ) : (
        <Link
          to="/kelola"
          className="font-medium text-[var(--color-accent-ink)] underline underline-offset-2 transition-colors duration-180 hover:text-accent"
        >
          Tambahkan di menu Kelola terlebih dahulu
        </Link>
      )}
    </div>
  )
}

function CatatanLampiran() {
  return (
    <p className="rounded-lg border border-dashed border-line bg-surface-2 px-3 py-2.5 text-[11px] text-muted">
      Lampiran berkas belum didukung. Isian form ini belum bisa menyertakan
      berkas, jadi field ini dilewati dan tidak ikut tersimpan.
    </p>
  )
}

function FieldGambar({
  value,
  onChange,
  readOnly,
}: {
  value: unknown
  onChange: (value: unknown) => void
  readOnly: boolean
}) {
  const fotos = daftarFotoJawaban(value)
  const [memproses, setMemproses] = useState(false)
  const [pesan, setPesan] = useState('')

  const onFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0 || memproses) return
      setMemproses(true)
      setPesan('')
      try {
        const hasil = await tambahFotoJawaban(fotos, files)
        onChange(hasil.fotos)
        if (hasil.skipped > 0) {
          setPesan(
            `${hasil.skipped} berkas dilewati (bukan foto / >2 MB / maks. 6 foto).`,
          )
        }
      } catch {
        setPesan('Foto gagal disiapkan. Coba pilih lagi.')
      } finally {
        setMemproses(false)
      }
    },
    [fotos, onChange, memproses],
  )

  return (
    <div className="grid gap-2">
      {fotos.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {fotos.map((foto, index) => {
            const src = foto.dataUrl ?? foto.url
            return (
              <div
                key={foto.path ?? foto.dataUrl ?? index}
                className="overflow-hidden rounded-[10px] border border-line bg-surface"
              >
                {src ? (
                  <img
                    src={src}
                    alt={foto.name || `Foto ${index + 1}`}
                    className="block h-24 w-full bg-line-2 object-cover"
                  />
                ) : null}
                <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                  <span className="truncate text-[11px] text-muted">
                    {foto.name || `Foto ${index + 1}`}
                  </span>
                  {!readOnly ? (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        onChange(fotos.filter((_, i) => i !== index))
                      }
                    >
                      Hapus
                    </Button>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      ) : null}

      {!readOnly ? (
        <>
          <DropZone
            onFiles={(files) => void onFiles(files)}
            title={memproses ? 'Menyiapkan foto…' : 'Tambah foto'}
            hint="JPG / PNG / WebP dari galeri atau kamera · maks. 6 foto, 2 MB per foto"
          />
          {pesan ? (
            <p className="text-[11px] font-semibold text-danger">{pesan}</p>
          ) : null}
        </>
      ) : (
        <p className="text-[11px] text-muted">
          Pratinjau: foto tidak bisa diunggah di sini.
        </p>
      )}
    </div>
  )
}

function DynamicFieldImpl({
  field,
  formId,
  value,
  onChange,
  invalid = false,
  onWargaDipilih,
  readOnly = false,
}: DynamicFieldProps) {
  const placeholder = field.placeholder ?? undefined
  const hint = field.deskripsi
  const error = invalid ? 'Wajib diisi.' : null

  // Kirim null saat kosong karena Number('') === 0 dan server menolak ''/NaN.
  const onNumber = useCallback(
    (raw: string) => {
      if (raw.trim() === '') {
        onChange(null)
        return
      }
      const angka = Number(raw)
      onChange(Number.isFinite(angka) ? angka : null)
    },
    [onChange],
  )

  const onSelect = useCallback(
    (raw: string) => onChange(raw === '' ? null : raw),
    [onChange],
  )

  const onCheckbox = useCallback(
    (opsi: string, dicentang: boolean) => {
      const sekarang = daftarTeks(value)
      const berikut = dicentang
        ? [...sekarang, opsi]
        : sekarang.filter((v) => v !== opsi)
      onChange(berikut)
    },
    [onChange, value],
  )

  const kolomGroup = (
    field.groupColumns.length > 0
      ? field.groupColumns
      : kolomGroupDefault(jumlahKolom(field))
  ).filter((c) => c.active !== false)
  const baris = barisGroup(value)
  // Tampilkan 1 baris siap isi sejak awal agar field di dalam Group langsung terlihat tanpa harus klik "Tambah baris".
  const barisTampil = baris.length > 0 ? baris : [buatBarisKosong(kolomGroup)]
  const banyakBaris = barisTampil.length > 1
  const ubahBaris = useCallback(
    (barisKe: number, kunci: string, isi: NilaiCellGroup) => {
      const dasar = baris.length > 0 ? baris : [buatBarisKosong(kolomGroup)]
      const berikut = dasar.map((b, i) =>
        i === barisKe ? { ...b, [kunci]: isi } : b,
      )
      // Kosongkan ke [] bila satu-satunya baris dikosongkan lagi supaya cek wajib tetap akurat.
      if (berikut.length === 1 && !barisTerisi(berikut[0]!)) {
        onChange([])
        return
      }
      onChange(berikut)
    },
    [baris, kolomGroup, onChange],
  )
  const hapusBaris = useCallback(
    (barisKe: number) => {
      const sisa = baris.filter((_, i) => i !== barisKe)
      if (sisa.length === 1 && !barisTerisi(sisa[0]!)) {
        onChange([])
        return
      }
      onChange(sisa)
    },
    [baris, onChange],
  )

  const isiGroup = (
    <div className="grid gap-2">
      {barisTampil.map((satu, barisKe) => (
        <div
          key={barisKe}
          className="rounded-lg border border-line-2 bg-surface-2 p-2.5"
        >
          {banyakBaris ? (
            <div className="mb-2 flex items-center justify-between gap-2">
              <b className="text-[12px] text-ink">Baris {barisKe + 1}</b>
              {readOnly ? null : (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => hapusBaris(barisKe)}
                  aria-label={`Hapus baris ${barisKe + 1}`}
                >
                  Hapus baris
                </Button>
              )}
            </div>
          ) : null}
          <div className="grid gap-2.5">
            {susunBarisGroup(kolomGroup).map((barisKolom, barisLayoutIdx) => (
              <div
                key={barisLayoutIdx}
                className="grid grid-cols-12 items-start gap-2.5 max-sm:grid-cols-1"
              >
                {barisKolom.map((column) => {
                  const kunci = column.key
                  const isi = satu[kunci]
                  if (kolomCheckboxTunggal(column)) {
                    return (
                      <div
                        key={kunci}
                        className={CLASS_COL_SPAN[column.span ?? 12]}
                      >
                        <FormField
                          label={column.label}
                          required={column.required === true}
                          hint={column.description}
                        >
                          <Checkbox
                            checked={isi === true}
                            onChange={(e) =>
                              ubahBaris(barisKe, kunci, e.target.checked)
                            }
                            disabled={readOnly}
                            aria-label={column.label}
                          />
                        </FormField>
                      </div>
                    )
                  }
                  const subField = kolomKeFieldRuntime(
                    field.id,
                    barisKe,
                    column,
                  )
                  return (
                    <div
                      key={kunci}
                      className={CLASS_COL_SPAN[column.span ?? 12]}
                    >
                      <DynamicFieldImpl
                        field={subField}
                        formId={formId}
                        value={isi}
                        onChange={(baru) =>
                          ubahBaris(barisKe, kunci, baru as NilaiCellGroup)
                        }
                        readOnly={readOnly}
                      />
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )

  switch (field.tipe) {
    case 'text': {
      // Saat readOnly (pratinjau), jatuh ke input teks biasa agar tidak memicu request server.
      if (field.cariWarga && !readOnly) {
        return (
          <FieldCariWarga
            kolom={field.cariWarga}
            label={field.label}
            value={value}
            onChange={onChange}
            hint={hint}
            error={error}
            invalid={invalid}
            placeholder={placeholder}
            required={field.wajib}
            onWargaDipilih={onWargaDipilih}
          />
        )
      }

      return (
        <FormField
          label={field.label}
          required={field.wajib}
          hint={hint}
          error={error}
          invalid={invalid}
        >
          <Input
            value={teksNilai(value)}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            invalid={invalid}
            disabled={readOnly}
          />
        </FormField>
      )
    }

    case 'textarea':
      return (
        <FormField
          label={field.label}
          required={field.wajib}
          hint={hint}
          error={error}
          invalid={invalid}
        >
          <Textarea
            value={teksNilai(value)}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            invalid={invalid}
            disabled={readOnly}
          />
        </FormField>
      )

    case 'number':
      return (
        <FormField
          label={field.label}
          required={field.wajib}
          hint={hint}
          error={error}
          invalid={invalid}
        >
          <Input
            type="number"
            value={angkaNilai(value)}
            onChange={(e) => onNumber(e.target.value)}
            placeholder={placeholder}
            invalid={invalid}
            disabled={readOnly}
          />
        </FormField>
      )

    case 'date':
    case 'time':
      return (
        <FormField
          label={field.label}
          required={field.wajib}
          hint={hint}
          error={error}
          invalid={invalid}
        >
          <Input
            type={field.tipe}
            value={teksNilai(value)}
            onChange={(e) => onSelect(e.target.value)}
            invalid={invalid}
            disabled={readOnly}
          />
        </FormField>
      )

    case 'select': {
      const opsi = opsiTampil(field)
      return (
        <FormField
          label={field.label}
          required={field.wajib}
          hint={hint}
          error={error}
          invalid={invalid}
        >
          {field.sumberOpsiTidakDikenali ? (
            <PeringatanOpsi pesan={pesanSumberTidakDikenali} />
          ) : null}
          {opsi.length === 0 && !field.sumberOpsiTidakDikenali ? (
            <CatatanOpsiKosong
              formId={formId}
              sumberOpsiLabel={field.sumberOpsiLabel}
            />
          ) : null}
          <Select
            value={teksNilai(value)}
            onChange={(e) => onSelect(e.target.value)}
            invalid={invalid}
            disabled={readOnly || opsi.length === 0}
          >
            <option value="">Pilih</option>
            {opsi.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </FormField>
      )
    }

    case 'radio': {
      const opsi = opsiTampil(field)
      return (
        <LabelBlok
          label={field.label}
          required={field.wajib}
          hint={hint}
          error={error}
          invalid={invalid}
        >
          {field.sumberOpsiTidakDikenali ? (
            <PeringatanOpsi pesan={pesanSumberTidakDikenali} />
          ) : null}
          {opsi.length === 0 && !field.sumberOpsiTidakDikenali ? (
            <CatatanOpsiKosong
              formId={formId}
              sumberOpsiLabel={field.sumberOpsiLabel}
            />
          ) : null}
          <div className="grid gap-1.5 max-md:grid-cols-1 sm:grid-cols-2">
            {opsi.map((o) => (
              <RadioCard
                key={o.value}
                title={o.label}
                inputProps={{
                  name: field.id,
                  value: o.value,
                  checked: teksNilai(value) === o.value,
                  onChange: () => onChange(o.value),
                  disabled: readOnly,
                }}
                className={readOnly ? 'cursor-default opacity-70' : undefined}
              />
            ))}
          </div>
        </LabelBlok>
      )
    }

    case 'checkbox': {
      const opsi = opsiTampil(field)
      const terpilih = daftarTeks(value)
      return (
        <LabelBlok
          label={field.label}
          required={field.wajib}
          hint={hint}
          error={error}
          invalid={invalid}
        >
          {field.sumberOpsiTidakDikenali ? (
            <PeringatanOpsi pesan={pesanSumberTidakDikenali} />
          ) : null}
          {opsi.length === 0 && !field.sumberOpsiTidakDikenali ? (
            <CatatanOpsiKosong
              formId={formId}
              sumberOpsiLabel={field.sumberOpsiLabel}
            />
          ) : null}
          <div className="grid gap-1.5">
            {opsi.map((o) => (
              <label
                key={o.value}
                className="flex items-center gap-2 text-[12.5px] text-ink-2"
              >
                <Checkbox
                  size="sm"
                  checked={terpilih.includes(o.value)}
                  onChange={(e) => onCheckbox(o.value, e.currentTarget.checked)}
                  disabled={readOnly}
                />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </LabelBlok>
      )
    }

    case 'group':
      return (
        <LabelBlok
          label={field.label}
          required={field.wajib}
          hint={hint}
          error={error}
          invalid={invalid}
        >
          {isiGroup}
        </LabelBlok>
      )

    case 'image':
      return (
        <FormField
          label={field.label}
          required={field.wajib}
          hint={`${hint ? `${hint} · ` : ''}Foto diunggah saat isian disimpan.`}
          error={error}
          invalid={invalid}
        >
          <FieldGambar
            value={value}
            onChange={onChange}
            readOnly={readOnly === true}
          />
        </FormField>
      )

    case 'file':
      return (
        <FormField
          label={field.label}
          required={field.wajib}
          hint={hint}
          error={error}
          invalid={invalid}
        >
          <CatatanLampiran />
        </FormField>
      )
  }
}

export const DynamicField = memo(DynamicFieldImpl)
