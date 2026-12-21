import { useMemo } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select, Checkbox } from '@/components/ui'
import { StatusBadge } from '@/components/ui/StatusBadge'
import {
  X,
  Settings,
  FolderOpen,
  AlertTriangle,
  Database,
  Lightbulb,
  Eye,
  EyeOff,
} from 'lucide-react'
import type {
  DraftField,
  DraftSection,
  DraftOpsi,
  TipeFieldEditor,
  SelectedItem,
} from './types'
import {
  TIPE_FIELD_LABELS,
  TIPE_FIELD_TERSEDIA,
  TIPE_BUTUH_OPSI,
} from './types'
import {
  SUMBER_SUGGEST,
  cariSumber,
  labelEnum,
  nilaiEnum,
  sumberOpsiPerKelompok,
  tipeBolehPakaiSumber,
  SUMBER_CARI_WARGA,
} from '@/lib/service/form-builder/sumber-opsi'
import type { KunciEditor } from '@/lib/form-builder/aturan-form-bawaan'
import {
  TIPE_KOLOM_GROUP,
  kolomGroupDefault,
} from '@/lib/form-builder/group-columns'
import type {
  RuleAutofill,
  RuleVisibilitas,
} from '@/lib/form-builder/engine/types'
import { PropertyPanelAutofill } from '@/components/kunjungan-rumah/PropertyPanelAutofill'
import { PropertyPanelVisibilitas } from '@/components/kunjungan-rumah/PropertyPanelVisibilitas'

const PANEL_CLASS =
  'h-full min-h-0 w-95 shrink-0 overflow-y-auto border-l border-line bg-surface-2 p-3 max-md:w-full max-md:border-l-0'

interface Props {
  selectedItem: SelectedItem
  onClose: () => void
  document: { sections: DraftSection[]; fields: DraftField[] } | null
  kunci: KunciEditor
  updateSection: (clientId: string, patch: Partial<DraftSection>) => void
  deleteSection: (clientId: string) => void
  updateField: (clientId: string, patch: Partial<DraftField>) => void
  deleteField: (clientId: string) => void
  addOpsi: (fieldClientId: string) => void
  updateOpsi: (
    fieldClientId: string,
    opsiClientId: string,
    patch: Partial<DraftOpsi>,
  ) => void
  deleteOpsi: (fieldClientId: string, opsiClientId: string) => void
  setSumberOpsi: (
    fieldClientId: string,
    type: string | null,
    key: string | null,
  ) => void
  rulesAutofill: RuleAutofill[]
  rulesVisibilitas: RuleVisibilitas[]
  setRulesAutofill: (rules: RuleAutofill[]) => void
  setRulesVisibilitas: (rules: RuleVisibilitas[]) => void
  disabled: boolean
}

export function SettingsPanel({
  selectedItem,
  onClose,
  document,
  kunci,
  updateSection,
  deleteSection,
  updateField,
  deleteField,
  addOpsi,
  updateOpsi,
  deleteOpsi,
  setSumberOpsi,
  rulesAutofill,
  rulesVisibilitas,
  setRulesAutofill,
  setRulesVisibilitas,
  disabled,
}: Props) {
  const fieldsWithSection = (document?.fields ?? []).map((field) => ({
    field,
    sectionName: document?.sections.find(
      (section) => section.clientId === field.sectionClientId,
    )?.nama,
  }))
  const ruleFields = fieldsWithSection
    .filter(
      ({ field, sectionName }) =>
        !kunci.sectionAturanDidukung ||
        (field.tipe !== 'group' &&
          sectionName !== undefined &&
          kunci.sectionAturanDidukung.has(sectionName)),
    )
    .map(({ field }) => ({
      id: field.clientId,
      nama: field.label || field.nama || 'Field tanpa nama',
    }))
  const catatanDukunganRule = kunci.catatanAturan
  if (!selectedItem) {
    return (
      <div className={PANEL_CLASS}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-ink">Pengaturan</h3>
          <Button size="sm" variant="ghost" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="text-center text-muted py-8">
          <Settings className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Pilih section atau field untuk mengedit</p>
        </div>
      </div>
    )
  }

  if (selectedItem.type === 'section') {
    return (
      <SectionSettings
        sectionClientId={selectedItem.clientId}
        onClose={onClose}
        document={document}
        kunci={kunci}
        updateSection={updateSection}
        deleteSection={deleteSection}
        allFields={ruleFields}
        rulesVisibilitas={rulesVisibilitas}
        setRulesVisibilitas={setRulesVisibilitas}
        disabled={disabled}
        canAddRule={
          !kunci.sectionAturanDidukung ||
          kunci.sectionAturanDidukung.has(
            document?.sections.find((s) => s.clientId === selectedItem.clientId)
              ?.nama ?? '',
          )
        }
        catatanDukunganRule={catatanDukunganRule}
      />
    )
  }

  return (
    <FieldSettings
      fieldClientId={selectedItem.clientId}
      onClose={onClose}
      document={document}
      kunci={kunci}
      updateField={updateField}
      deleteField={deleteField}
      addOpsi={addOpsi}
      updateOpsi={updateOpsi}
      deleteOpsi={deleteOpsi}
      setSumberOpsi={setSumberOpsi}
      allFields={ruleFields}
      rulesAutofill={rulesAutofill}
      rulesVisibilitas={rulesVisibilitas}
      setRulesAutofill={setRulesAutofill}
      setRulesVisibilitas={setRulesVisibilitas}
      disabled={disabled}
      canAddRule={
        !kunci.sectionAturanDidukung ||
        kunci.sectionAturanDidukung.has(
          fieldsWithSection.find(
            ({ field }) => field.clientId === selectedItem.clientId,
          )?.sectionName ?? '',
        )
      }
      catatanDukunganRule={catatanDukunganRule}
    />
  )
}

function SectionSettings({
  sectionClientId,
  onClose,
  document,
  kunci,
  updateSection,
  deleteSection,
  allFields,
  rulesVisibilitas,
  setRulesVisibilitas,
  disabled,
  canAddRule,
  catatanDukunganRule,
}: {
  sectionClientId: string
  onClose: () => void
  document: { sections: DraftSection[]; fields: DraftField[] } | null
  kunci: KunciEditor
  updateSection: (clientId: string, patch: Partial<DraftSection>) => void
  deleteSection: (clientId: string) => void
  allFields: { id: string; nama: string }[]
  rulesVisibilitas: RuleVisibilitas[]
  setRulesVisibilitas: (rules: RuleVisibilitas[]) => void
  disabled: boolean
  canAddRule: boolean
  catatanDukunganRule?: string
}) {
  const section = document?.sections.find((s) => s.clientId === sectionClientId)
  if (!section) return null

  return (
    <div className={PANEL_CLASS}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-1">
          <FolderOpen className="w-4 h-4" /> Section
        </h3>
        <Button size="sm" variant="ghost" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="grid gap-3">
        <div>
          <label className="block text-xs font-medium text-ink-2 mb-1">
            Nama section
          </label>
          <Input
            value={section.nama}
            onChange={(e) =>
              updateSection(sectionClientId, { nama: e.target.value })
            }
            placeholder="Nama section"
            disabled={kunci.namaSection}
          />
          {kunci.namaSection ? (
            <p className="text-[10px] text-muted mt-0.5">
              Nama section form ini dipetakan ke form kader secara langsung,
              jadi tidak bisa diubah.
            </p>
          ) : null}
        </div>

        <div>
          <label className="block text-xs font-medium text-ink-2 mb-1">
            Deskripsi (opsional)
          </label>
          <Textarea
            value={section.deskripsi ?? ''}
            onChange={(e) =>
              updateSection(sectionClientId, { deskripsi: e.target.value })
            }
            placeholder="Deskripsi section"
            rows={2}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-ink-2">
          <Checkbox
            checked={section.aktif}
            onChange={(e) =>
              updateSection(sectionClientId, { aktif: e.target.checked })
            }
          />
          Aktif (tampil di form)
        </label>

        {kunci.sectionTidakBolehDihapus(section.nama) ? null : (
          <div className="pt-2 border-t border-line">
            <Button
              size="sm"
              variant="danger"
              className="w-full"
              onClick={() => {
                deleteSection(sectionClientId)
                onClose()
              }}
            >
              Hapus Section
            </Button>
          </div>
        )}
        <PropertyPanelVisibilitas
          targetType="section"
          targetId={sectionClientId}
          allFields={allFields}
          rules={rulesVisibilitas}
          onChange={setRulesVisibilitas}
          disabled={disabled}
          canAdd={canAddRule}
          catatan={catatanDukunganRule}
        />
      </div>
    </div>
  )
}

function FieldSettings({
  fieldClientId,
  onClose,
  document,
  kunci,
  updateField,
  deleteField,
  addOpsi,
  updateOpsi,
  deleteOpsi,
  setSumberOpsi,
  allFields,
  rulesAutofill,
  rulesVisibilitas,
  setRulesAutofill,
  setRulesVisibilitas,
  disabled,
  canAddRule,
  catatanDukunganRule,
}: {
  fieldClientId: string
  onClose: () => void
  document: { sections: DraftSection[]; fields: DraftField[] } | null
  kunci: KunciEditor
  updateField: (clientId: string, patch: Partial<DraftField>) => void
  deleteField: (clientId: string) => void
  addOpsi: (fieldClientId: string) => void
  updateOpsi: (
    fieldClientId: string,
    opsiClientId: string,
    patch: Partial<DraftOpsi>,
  ) => void
  deleteOpsi: (fieldClientId: string, opsiClientId: string) => void
  setSumberOpsi: (
    fieldClientId: string,
    type: string | null,
    key: string | null,
  ) => void
  allFields: { id: string; nama: string }[]
  rulesAutofill: RuleAutofill[]
  rulesVisibilitas: RuleVisibilitas[]
  setRulesAutofill: (rules: RuleAutofill[]) => void
  setRulesVisibilitas: (rules: RuleVisibilitas[]) => void
  disabled: boolean
  canAddRule: boolean
  catatanDukunganRule?: string
}) {
  const field = document?.fields.find((f) => f.clientId === fieldClientId)
  if (!field) return null

  const needsOptions = TIPE_BUTUH_OPSI.includes(field.tipe)
  const hasOptions = field.opsi.some((o) => o.value.trim() && o.aktif)
  const isSuggest = field.optionSourceType === SUMBER_SUGGEST
  const source = cariSumber(field.optionSourceType, field.optionSourceKey)
  const sumberAktif = isSuggest || source !== null
  const groupColumns =
    field.groupColumns ?? kolomGroupDefault(field.jumlahKolom ?? 2)

  const ubahJumlahKolom = (jumlahDiminta: number) => {
    const jumlah = Math.max(1, jumlahDiminta || 1)
    const sebelum =
      field.groupColumns ?? kolomGroupDefault(field.jumlahKolom ?? 2)
    const berikut = Array.from(
      { length: jumlah },
      (_, index) =>
        sebelum[index] ?? {
          key: `kolom${index + 1}`,
          label: `Kolom ${index + 1}`,
          type: 'text' as const,
          options: [],
        },
    )
    updateField(fieldClientId, { jumlahKolom: jumlah, groupColumns: berikut })
  }

  const ubahKolomGroup = (
    index: number,
    patch: Partial<(typeof groupColumns)[number]>,
  ) => {
    updateField(fieldClientId, {
      groupColumns: groupColumns.map((column, i) =>
        i === index ? { ...column, ...patch } : column,
      ),
    })
  }
  // Field bawaan seperti record_legacy (group) bisa bertipe di luar kunci.tipe; tetap ditampilkan agar select tidak kosong.
  const tipeTersedia = kunci.tipe
    ? TIPE_FIELD_TERSEDIA.filter((t) => kunci.tipe!.has(t))
    : TIPE_FIELD_TERSEDIA
  const tipeDiKunci = kunci.tipe !== null && !kunci.tipe.has(field.tipe)
  const tipeDiLuarDaftar = !tipeTersedia.includes(field.tipe)
  const bolehHapusField = !kunci.namaFieldTidakBolehDihapus(field.nama)
  const sumberTersedia = useMemo(
    () =>
      kunci.optionSource
        ? []
        : sumberOpsiPerKelompok()
            .map((g) => ({
              ...g,
              daftar: g.daftar.filter((s) =>
                tipeBolehPakaiSumber({
                  tipe: field.tipe,
                  type: s.type,
                  key: s.key,
                }),
              ),
            }))
            .filter((g) => g.daftar.length > 0),
    [field.tipe, kunci.optionSource],
  )
  return (
    <div className={PANEL_CLASS}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-ink">
          <Settings className="h-4 w-4 shrink-0" />
          <span className="truncate">{TIPE_FIELD_LABELS[field.tipe]}</span>
        </h3>
        <div className="flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-2">
            <Checkbox
              size="sm"
              checked={field.wajib}
              onChange={(e) =>
                updateField(fieldClientId, { wajib: e.target.checked })
              }
            />
            Wajib diisi
          </label>
          <button
            type="button"
            onClick={() => updateField(fieldClientId, { aktif: !field.aktif })}
            aria-pressed={field.aktif}
            aria-label={
              field.aktif ? 'Aktif (tampil di form)' : 'Nonaktif (tersembunyi)'
            }
            title={
              field.aktif
                ? 'Aktif (klik untuk sembunyikan)'
                : 'Nonaktif (klik untuk aktifkan)'
            }
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
              field.aktif
                ? 'border-accent-border bg-accent-light text-accent'
                : 'border-warn-border bg-warn-soft text-amber-500 hover:bg-warn-soft/80'
            }`}
          >
            {field.aktif ? (
              <Eye className="h-4 w-4" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div className="grid gap-3">
        <div>
          <label className="block text-xs font-medium text-ink-2 mb-1">
            Pertanyaan
          </label>
          <Input
            value={field.label}
            onChange={(e) =>
              updateField(fieldClientId, { label: e.target.value })
            }
            placeholder="Contoh: Tekanan darah"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink-2 mb-1">
            Kode Pertanyaan (opsional)
          </label>
          <Input
            value={field.nama}
            onChange={(e) =>
              updateField(fieldClientId, {
                nama: e.target.value.replace(/[^a-zA-Z0-9_]/g, ''),
              })
            }
            placeholder="tekanan_darah"
            disabled={!!field.id}
          />
          {field.id && (
            <p className="text-[10px] text-muted mt-0.5">
              Kode terkunci karena sudah punya jawaban tersimpan
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-ink-2 mb-1">
            Tipe
          </label>
          <Select
            value={field.tipe}
            onChange={(e) => {
              const tipe = e.target.value as TipeFieldEditor
              const patch: Partial<DraftField> = {
                tipe,
                jumlahKolom: tipe === 'group' ? 2 : null,
                groupColumns:
                  tipe === 'group' ? kolomGroupDefault(2) : undefined,
              }
              if (!TIPE_BUTUH_OPSI.includes(tipe)) patch.opsi = []
              if (
                field.optionSourceType &&
                !tipeBolehPakaiSumber({
                  tipe,
                  type: field.optionSourceType,
                  key: field.optionSourceKey,
                })
              ) {
                patch.optionSourceType = null
                patch.optionSourceKey = null
              }
              updateField(fieldClientId, patch)
            }}
            disabled={tipeDiKunci}
          >
            {tipeDiLuarDaftar ? (
              <option value={field.tipe}>
                {TIPE_FIELD_LABELS[field.tipe]}
              </option>
            ) : null}
            {tipeTersedia.map((t) => (
              <option key={t} value={t}>
                {TIPE_FIELD_LABELS[t]}
              </option>
            ))}
          </Select>
          {kunci.tipe ? (
            <p className="text-[10px] text-muted mt-0.5">
              Form ini hanya bisa diisi dengan tipe:{' '}
              {[...kunci.tipe].join(', ')}.
            </p>
          ) : null}
        </div>

        {field.tipe === 'group' && (
          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1">
              Jumlah kolom per baris
            </label>
            <Input
              type="number"
              min={1}
              value={field.jumlahKolom ?? 2}
              onChange={(e) => ubahJumlahKolom(Number(e.target.value))}
            />
          </div>
        )}

        {field.tipe === 'group' ? (
          <div className="grid gap-3 rounded-lg border border-line bg-surface-2 p-3">
            <div>
              <p className="text-xs font-semibold text-ink">Kolom grup</p>
              <p className="mt-0.5 text-[10px] text-muted">
                Atur label, tipe jawaban, dan opsi untuk tiap kolom.
              </p>
            </div>
            {groupColumns.map((column, index) => (
              <div
                key={column.key}
                className="grid gap-2 border-t border-line pt-3"
              >
                <label className="grid gap-1 text-xs font-medium text-ink-2">
                  Nama kolom {index + 1}
                  <Input
                    value={column.label}
                    onChange={(e) =>
                      ubahKolomGroup(index, { label: e.target.value })
                    }
                    placeholder={`Kolom ${index + 1}`}
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-ink-2">
                  Tipe isian
                  <Select
                    value={column.type}
                    onChange={(e) =>
                      ubahKolomGroup(index, {
                        type: e.target
                          .value as (typeof TIPE_KOLOM_GROUP)[number],
                        options: [],
                      })
                    }
                  >
                    {TIPE_KOLOM_GROUP.map((type) => (
                      <option key={type} value={type}>
                        {TIPE_FIELD_LABELS[type]}
                      </option>
                    ))}
                  </Select>
                </label>
                {column.type === 'select' || column.type === 'radio' ? (
                  <label className="grid gap-1 text-xs font-medium text-ink-2">
                    Opsi jawaban (satu per baris)
                    <Textarea
                      value={column.options.join('\n')}
                      onChange={(e) =>
                        ubahKolomGroup(index, {
                          options: e.target.value
                            .split('\n')
                            .map((option) => option.trim()),
                        })
                      }
                      placeholder={'Ya\nTidak'}
                      rows={3}
                    />
                  </label>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}

        <div>
          <label className="block text-xs font-medium text-ink-2 mb-1">
            Placeholder (opsional)
          </label>
          <Input
            value={field.placeholder ?? ''}
            onChange={(e) =>
              updateField(fieldClientId, { placeholder: e.target.value })
            }
            placeholder="Contoh: 120/80"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink-2 mb-1">
            Catatan untuk petugas (opsional)
          </label>
          <Textarea
            value={field.deskripsi ?? ''}
            onChange={(e) =>
              updateField(fieldClientId, { deskripsi: e.target.value })
            }
            placeholder="Petunjuk isi..."
            rows={2}
          />
        </div>

        {(needsOptions || field.tipe === 'text') && (
          <fieldset className="rounded-lg border border-line p-3">
            <legend className="px-1 text-xs font-semibold text-ink-2 flex items-center gap-1">
              {needsOptions ? 'Pilihan jawaban' : 'Sumber data / saran'}{' '}
              {needsOptions &&
                (hasOptions || sumberAktif ? (
                  <StatusBadge variant="done">Siap</StatusBadge>
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 text-danger" />
                ))}
            </legend>

            {sumberTersedia.length > 0 ? (
              <div className="grid gap-1.5">
                <label className="block text-xs font-medium text-ink-2">
                  Sumber pilihan
                </label>
                <Select
                  value={
                    field.optionSourceType
                      ? `${field.optionSourceType}::${field.optionSourceKey ?? ''}`
                      : ''
                  }
                  onChange={(e) => {
                    const nilai = e.target.value
                    if (!nilai) {
                      setSumberOpsi(fieldClientId, null, null)
                      return
                    }
                    const [type = '', ...sisa] = nilai.split('::')
                    setSumberOpsi(fieldClientId, type, sisa.join('::') || null)
                  }}
                >
                  <option value="">
                    {needsOptions ? 'Manual (ketik sendiri)' : 'Isian bebas'}
                  </option>
                  {sumberTersedia.map((g) => (
                    <optgroup key={g.kelompok} label={g.kelompok}>
                      {g.daftar.map((s) => (
                        <option
                          key={`${s.type}::${s.key}`}
                          value={`${s.type}::${s.key}`}
                        >
                          {s.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
                <p className="text-[11px] font-normal text-muted">
                  {isSuggest
                    ? 'Daftar saran muncul sebagai pilihan saat petugas mengetik. Isian tetap bebas, jadi nilai di luar daftar ini tetap diterima.'
                    : source
                      ? source.perluServer
                        ? `Daftar jawaban diambil dari database (${source.label}) saat form diisi, jadi ikut berubah sendiri mengikuti datanya.`
                        : `Daftar jawaban diambil dari daftar tetap (${source.label}).`
                      : needsOptions
                        ? 'Pilih sumber supaya pilihan jawabannya diambil dari data yang sudah ada, tanpa mengetik ulang.'
                        : 'Biarkan isian bebas, atau pilih sumber untuk pencarian data warga / daftar saran.'}
                </p>
                {source && !source.perluServer ? (
                  <div className="rounded-lg border border-line bg-surface px-2.5 py-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      {nilaiEnum(source.key)?.length ?? 0} nilai
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {(nilaiEnum(source.key) ?? []).map((v) => (
                        <span
                          key={v}
                          className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] text-ink-2"
                        >
                          {labelEnum(v)}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {needsOptions && !sumberAktif ? (
              <>
                {field.opsi.length === 0 ? (
                  <p className="mt-2 py-2 text-center text-sm text-muted">
                    Belum ada opsi
                  </p>
                ) : (
                  <div className="mt-2 overflow-hidden rounded-lg border border-line bg-surface">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-line bg-surface-2 text-left text-[11px] font-semibold text-muted">
                          <th className="px-2 py-1.5">Label</th>
                          <th className="px-2 py-1.5">Key (opsional)</th>
                          <th className="w-8 px-1 py-1.5" aria-label="Hapus" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {field.opsi.map((o) => (
                          <tr key={o.clientId}>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={o.label}
                                placeholder="Label"
                                onChange={(e) =>
                                  updateOpsi(fieldClientId, o.clientId, {
                                    label: e.target.value,
                                  })
                                }
                                className="w-full rounded border border-control bg-surface px-2 py-1.5 text-xs text-ink outline-none placeholder:text-muted-soft focus:border-accent focus:ring-1 focus:ring-accent-light"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={o.value}
                                placeholder="kode_opsi"
                                onChange={(e) =>
                                  updateOpsi(fieldClientId, o.clientId, {
                                    value: e.target.value,
                                  })
                                }
                                className="w-full rounded border border-control bg-surface px-2 py-1.5 font-mono text-xs text-ink outline-none placeholder:font-sans placeholder:text-muted-soft focus:border-accent focus:ring-1 focus:ring-accent-light"
                              />
                            </td>
                            <td className="p-1 text-center">
                              <button
                                type="button"
                                aria-label="Hapus opsi"
                                title="Hapus opsi"
                                onClick={() =>
                                  deleteOpsi(fieldClientId, o.clientId)
                                }
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-danger transition-colors hover:bg-danger-soft"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-2 w-full"
                  onClick={() => addOpsi(fieldClientId)}
                >
                  + Tambah opsi
                </Button>
              </>
            ) : isSuggest ? (
              <>
                <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-ink-2">
                  <Lightbulb className="h-3.5 w-3.5 text-amber-500" /> Daftar
                  saran
                </div>
                {field.opsi.length === 0 ? (
                  <p className="mt-1 py-2 text-center text-sm text-muted">
                    Belum ada saran. Field tetap bisa diisi bebas.
                  </p>
                ) : (
                  <div className="mt-1 overflow-hidden rounded-lg border border-line bg-surface">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-line bg-surface-2 text-left text-[11px] font-semibold text-muted">
                          <th className="px-2 py-1.5">Label</th>
                          <th className="px-2 py-1.5">Key (opsional)</th>
                          <th className="w-8 px-1 py-1.5" aria-label="Hapus" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {field.opsi.map((o) => (
                          <tr key={o.clientId}>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={o.label}
                                placeholder="Label"
                                onChange={(e) =>
                                  updateOpsi(fieldClientId, o.clientId, {
                                    label: e.target.value,
                                  })
                                }
                                className="w-full rounded border border-control bg-surface px-2 py-1.5 text-xs text-ink outline-none placeholder:text-muted-soft focus:border-accent focus:ring-1 focus:ring-accent-light"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={o.value}
                                placeholder="kode_opsi"
                                onChange={(e) =>
                                  updateOpsi(fieldClientId, o.clientId, {
                                    value: e.target.value,
                                  })
                                }
                                className="w-full rounded border border-control bg-surface px-2 py-1.5 font-mono text-xs text-ink outline-none placeholder:font-sans placeholder:text-muted-soft focus:border-accent focus:ring-1 focus:ring-accent-light"
                              />
                            </td>
                            <td className="p-1 text-center">
                              <button
                                type="button"
                                aria-label="Hapus saran"
                                title="Hapus saran"
                                onClick={() =>
                                  deleteOpsi(fieldClientId, o.clientId)
                                }
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-danger transition-colors hover:bg-danger-soft"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-2 w-full"
                  onClick={() => addOpsi(fieldClientId)}
                >
                  + Tambah saran
                </Button>
              </>
            ) : needsOptions ? (
              <p className="mt-2 flex items-start gap-1.5 text-[11px] font-normal text-muted">
                <Database className="mt-0.5 w-3.5 h-3.5 shrink-0" />
                Opsi manual disembunyikan karena jawaban diambil dari sumber di
                atas. Pilih "Manual" untuk mengetik sendiri.
              </p>
            ) : null}
          </fieldset>
        )}

        {bolehHapusField ? (
          <div className="pt-2 border-t border-line">
            <Button
              size="sm"
              variant="danger"
              className="w-full"
              onClick={() => {
                deleteField(fieldClientId)
                onClose()
              }}
            >
              Hapus Field
            </Button>
          </div>
        ) : (
          <p className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-[11px] text-muted">
            Field ini tidak bisa dihapus karena seluruh data kunjungan rumah
            disimpan di sini.
          </p>
        )}
        {field.optionSourceType === SUMBER_CARI_WARGA ? (
          <PropertyPanelAutofill
            triggerFieldId={fieldClientId}
            allFields={allFields}
            rules={rulesAutofill}
            onChange={setRulesAutofill}
            disabled={disabled}
            canAdd={canAddRule}
            catatan={catatanDukunganRule}
          />
        ) : null}
        <PropertyPanelVisibilitas
          targetType="field"
          targetId={fieldClientId}
          allFields={allFields}
          rules={rulesVisibilitas}
          onChange={setRulesVisibilitas}
          disabled={disabled}
          canAdd={canAddRule}
          catatan={catatanDukunganRule}
        />
      </div>
    </div>
  )
}
