import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select, Checkbox } from '@/components/ui'
import { StatusBadge } from '@/components/ui/StatusBadge'
import {
  X,
  Settings,
  FolderOpen,
  AlertTriangle,
  Database,
  Eye,
  EyeOff,
  ArrowLeft,
  LayoutGrid,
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
import { keCamelCase } from '@/lib/service/form-builder/validasi'
import {
  cariSumber,
  labelEnum,
  nilaiEnum,
  sumberOpsiPerKelompok,
  tipeBolehPakaiSumber,
  SUMBER_CARI_WARGA,
} from '@/lib/service/form-builder/sumber-opsi'
import type { KunciEditor } from '@/lib/form-builder/aturan-form-bawaan'
import {
  LABEL_SPAN_GROUP,
  TIPE_KOLOM_GROUP,
  buatKeyKolomUnik,
  opsiKolomTerstruktur,
  susunBarisGroup,
} from '@/lib/form-builder/group-columns'
import type {
  GroupColumnDefinition,
  GroupColumnOptionItem,
  TipeKolomGroup,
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
  onSelectItem: (item: SelectedItem) => void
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
  updateGroupColumn: (
    fieldClientId: string,
    columnKey: string,
    patch: Partial<GroupColumnDefinition>,
  ) => void
  deleteGroupColumn: (fieldClientId: string, columnKey: string) => void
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
  onSelectItem,
  document,
  kunci,
  updateSection,
  deleteSection,
  updateField,
  deleteField,
  addOpsi,
  updateOpsi,
  deleteOpsi,
  updateGroupColumn,
  deleteGroupColumn,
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

  if (selectedItem.type === 'group-column') {
    return (
      <GroupColumnSettings
        fieldClientId={selectedItem.fieldClientId}
        columnKey={selectedItem.columnKey}
        document={document}
        kunci={kunci}
        disabled={disabled}
        onBackToGroup={() =>
          onSelectItem({ type: 'field', clientId: selectedItem.fieldClientId })
        }
        onUpdateColumn={(patch) =>
          updateGroupColumn(
            selectedItem.fieldClientId,
            selectedItem.columnKey,
            patch,
          )
        }
        onDeleteColumn={() =>
          deleteGroupColumn(selectedItem.fieldClientId, selectedItem.columnKey)
        }
      />
    )
  }

  return (
    <FieldSettings
      fieldClientId={selectedItem.clientId}
      onClose={onClose}
      onSelectGroupColumn={(columnKey) =>
        onSelectItem({
          type: 'group-column',
          fieldClientId: selectedItem.clientId,
          columnKey,
        })
      }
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
  onSelectGroupColumn,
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
  onSelectGroupColumn: (columnKey: string) => void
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
  const groupRows =
    field.tipe === 'group' ? susunBarisGroup(field.groupColumns ?? []) : []
  // Field bawaan seperti record_legacy (group) bisa bertipe di luar kunci.tipe; tetap ditampilkan agar select tidak kosong.
  const tipeTersedia = kunci.tipe
    ? TIPE_FIELD_TERSEDIA.filter((t) => kunci.tipe!.has(t))
    : TIPE_FIELD_TERSEDIA
  const tipeDiKunci = kunci.tipe !== null && !kunci.tipe.has(field.tipe)
  const tipeDiLuarDaftar = !tipeTersedia.includes(field.tipe)
  const bolehHapusField = !kunci.namaFieldTidakBolehDihapus(field.nama)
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
            placeholder={keCamelCase(field.label) || 'tekananDarah'}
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
                jumlahKolom: tipe === 'group' ? 0 : null,
                groupColumns: tipe === 'group' ? [] : undefined,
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

        {field.tipe === 'group' ? (
          <div className="grid gap-2.5 rounded-lg border border-line bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <LayoutGrid className="h-3.5 w-3.5 text-accent" /> Isi & layout
                Group
              </p>
              <span className="text-[11px] text-muted">
                {(field.groupColumns ?? []).length} field
              </span>
            </div>
            {groupRows.length === 0 ? (
              <p className="text-xs leading-relaxed text-muted">
                Tarik komponen atau template langsung ke kartu Group di canvas
                untuk menyusun isinya.
              </p>
            ) : (
              <div className="grid gap-2">
                {groupRows.map((baris, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="grid gap-1.5 rounded-md border border-line-2 bg-surface-2/60 p-2"
                  >
                    <span className="text-[11px] font-semibold text-muted">
                      Baris {rowIdx + 1}
                    </span>
                    <div className="grid gap-1">
                      {baris.map((col) => (
                        <button
                          key={col.key}
                          type="button"
                          onClick={() => onSelectGroupColumn(col.key)}
                          className="flex items-center justify-between gap-2 rounded border border-line bg-surface px-2 py-1.5 text-left text-xs transition-colors hover:border-accent"
                        >
                          <span className="truncate font-medium text-ink">
                            {col.label || '(tanpa label)'}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted">
                            {TIPE_FIELD_LABELS[col.type]} ·{' '}
                            {LABEL_SPAN_GROUP[col.span ?? 12]}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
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
          <FieldOpsiEditor
            tipe={field.tipe}
            optionSourceType={field.optionSourceType}
            optionSourceKey={field.optionSourceKey}
            opsi={field.opsi.map((o) => ({
              id: o.clientId,
              label: o.label,
              value: o.value,
              aktif: o.aktif,
            }))}
            disabled={disabled}
            kunciOptionSource={kunci.optionSource}
            onSetSumber={(type, key) => setSumberOpsi(fieldClientId, type, key)}
            onAddOpsi={() => addOpsi(fieldClientId)}
            onUpdateOpsi={(id, patch) => updateOpsi(fieldClientId, id, patch)}
            onDeleteOpsi={(id) => deleteOpsi(fieldClientId, id)}
          />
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

function FieldOpsiEditor({
  tipe,
  optionSourceType,
  optionSourceKey,
  opsi,
  disabled,
  kunciOptionSource,
  onSetSumber,
  onAddOpsi,
  onUpdateOpsi,
  onDeleteOpsi,
}: {
  tipe: TipeFieldEditor
  optionSourceType: string | null
  optionSourceKey: string | null
  opsi: Array<{ id: string; label: string; value: string; aktif: boolean }>
  disabled: boolean
  kunciOptionSource: boolean
  onSetSumber: (type: string | null, key: string | null) => void
  onAddOpsi: () => void
  onUpdateOpsi: (id: string, patch: { label?: string; value?: string }) => void
  onDeleteOpsi: (id: string) => void
}) {
  const needsOptions = TIPE_BUTUH_OPSI.includes(tipe)
  const hasOptions = opsi.some(
    (o) => (o.value.trim() || keCamelCase(o.label)) && o.aktif,
  )
  const source = cariSumber(optionSourceType, optionSourceKey)
  const sumberAktif = source !== null
  const sumberTersedia = useMemo(
    () =>
      kunciOptionSource
        ? []
        : sumberOpsiPerKelompok()
            .map((g) => ({
              ...g,
              daftar: g.daftar.filter((s) =>
                tipeBolehPakaiSumber({
                  tipe,
                  type: s.type,
                  key: s.key,
                }),
              ),
            }))
            .filter((g) => g.daftar.length > 0),
    [tipe, kunciOptionSource],
  )

  return (
    <fieldset className="rounded-lg border border-line p-3">
      <legend className="flex items-center gap-1 px-1 text-xs font-semibold text-ink-2">
        {needsOptions ? 'Pilihan jawaban' : 'Sumber data'}{' '}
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
            disabled={disabled}
            value={
              optionSourceType
                ? `${optionSourceType}::${optionSourceKey ?? ''}`
                : ''
            }
            onChange={(e) => {
              const nilai = e.target.value
              if (!nilai) {
                onSetSumber(null, null)
                return
              }
              const [type = '', ...sisa] = nilai.split('::')
              onSetSumber(type, sisa.join('::') || null)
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
            {source
              ? source.perluServer
                ? `Daftar jawaban diambil dari database (${source.label}) saat form diisi, jadi ikut berubah sendiri mengikuti datanya.`
                : `Daftar jawaban diambil dari daftar tetap (${source.label}).`
              : needsOptions
                ? 'Pilih sumber supaya pilihan jawabannya diambil dari data yang sudah ada, tanpa mengetik ulang.'
                : 'Biarkan isian bebas, atau pilih sumber untuk pencarian data warga.'}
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
          {opsi.length === 0 ? (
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
                  {opsi.map((o) => (
                    <tr key={o.id}>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={o.label}
                          disabled={disabled}
                          placeholder="Label"
                          onChange={(e) =>
                            onUpdateOpsi(o.id, { label: e.target.value })
                          }
                          className="w-full rounded border border-control bg-surface px-2 py-1.5 text-xs text-ink outline-none placeholder:text-muted-soft focus:border-accent focus:ring-1 focus:ring-accent-light"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={o.value}
                          disabled={disabled}
                          placeholder={keCamelCase(o.label) || 'otomatis'}
                          onChange={(e) =>
                            onUpdateOpsi(o.id, { value: e.target.value })
                          }
                          className="w-full rounded border border-control bg-surface px-2 py-1.5 font-mono text-xs text-ink outline-none placeholder:font-sans placeholder:text-muted-soft focus:border-accent focus:ring-1 focus:ring-accent-light"
                        />
                      </td>
                      <td className="p-1 text-center">
                        {!disabled ? (
                          <button
                            type="button"
                            aria-label="Hapus opsi"
                            title="Hapus opsi"
                            onClick={() => onDeleteOpsi(o.id)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-danger transition-colors hover:bg-danger-soft"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!disabled ? (
            <Button
              size="sm"
              variant="ghost"
              className="mt-2 w-full"
              onClick={onAddOpsi}
            >
              + Tambah opsi
            </Button>
          ) : null}
        </>
      ) : needsOptions ? (
        <p className="mt-2 flex items-start gap-1.5 text-[11px] font-normal text-muted">
          <Database className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Opsi manual disembunyikan karena jawaban diambil dari sumber di atas.
          Pilih "Manual" untuk mengetik sendiri.
        </p>
      ) : null}
    </fieldset>
  )
}

function GroupColumnSettings({
  fieldClientId,
  columnKey,
  document,
  kunci,
  disabled,
  onBackToGroup,
  onUpdateColumn,
  onDeleteColumn,
}: {
  fieldClientId: string
  columnKey: string
  document: { sections: DraftSection[]; fields: DraftField[] } | null
  kunci: KunciEditor
  disabled: boolean
  onBackToGroup: () => void
  onUpdateColumn: (patch: Partial<GroupColumnDefinition>) => void
  onDeleteColumn: () => void
}) {
  const groupField = document?.fields.find(
    (f) => f.clientId === fieldClientId && f.tipe === 'group',
  )
  const column = groupField?.groupColumns?.find((c) => c.key === columnKey)

  // Simpan draft lokal kode agar pengguna bisa menghapus habis dan mengetik ulang tanpa kehilangan pilihan kolom.
  const [kodeDraft, setKodeDraft] = useState(column?.key ?? '')
  useEffect(() => {
    setKodeDraft(column?.key ?? '')
  }, [columnKey, column?.key])

  if (!groupField || !column) return null

  const needsOptions = TIPE_BUTUH_OPSI.includes(column.type)
  const isAktif = column.active !== false
  const isWajib = column.required === true
  const opsiTerstruktur = opsiKolomTerstruktur(column)

  const simpanOpsi = (berikut: GroupColumnOptionItem[]) => {
    onUpdateColumn({
      optionItems: berikut,
      options: berikut
        .filter((o) => o.aktif !== false)
        .map((o) => o.value.trim() || keCamelCase(o.label) || o.label.trim())
        .filter(Boolean),
    })
  }

  return (
    <div className={PANEL_CLASS}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToGroup}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-sm font-semibold text-ink transition-colors hover:bg-accent-light hover:text-accent"
          title="Kembali ke pengaturan Group"
        >
          <ArrowLeft className="h-4 w-4 text-accent" /> Group
        </button>
        <div className="flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-2">
            <Checkbox
              size="sm"
              checked={isWajib}
              disabled={disabled}
              onChange={(e) => onUpdateColumn({ required: e.target.checked })}
            />
            Wajib diisi
          </label>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onUpdateColumn({ active: !isAktif })}
            aria-pressed={isAktif}
            aria-label={
              isAktif ? 'Aktif (tampil di form)' : 'Nonaktif (tersembunyi)'
            }
            title={
              isAktif
                ? 'Aktif (klik untuk sembunyikan)'
                : 'Nonaktif (klik untuk aktifkan)'
            }
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors disabled:opacity-50 ${
              isAktif
                ? 'border-accent-border bg-accent-light text-accent'
                : 'border-warn-border bg-warn-soft text-amber-500 hover:bg-warn-soft/80'
            }`}
          >
            {isAktif ? (
              <Eye className="h-4 w-4" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div className="grid gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-2">
            Pertanyaan
          </label>
          <Input
            value={column.label}
            disabled={disabled}
            onChange={(e) => onUpdateColumn({ label: e.target.value })}
            placeholder="Contoh: Tekanan darah"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-2">
            Kode Pertanyaan (opsional)
          </label>
          <Input
            value={kodeDraft}
            disabled={disabled}
            onChange={(e) => {
              const bersih = e.target.value.replace(/[^a-zA-Z0-9_]/g, '')
              setKodeDraft(bersih)
              const duplikat = (groupField.groupColumns ?? []).some(
                (c) => c.key !== columnKey && c.key === bersih,
              )
              if (bersih && !duplikat) onUpdateColumn({ key: bersih })
            }}
            onBlur={() => {
              if (kodeDraft.trim()) return
              const kunciLain = new Set(
                (groupField.groupColumns ?? [])
                  .filter((c) => c.key !== columnKey)
                  .map((c) => c.key),
              )
              const otomatis = buatKeyKolomUnik(
                column.label || column.type,
                kunciLain,
              )
              setKodeDraft(otomatis)
              if (otomatis !== column.key) onUpdateColumn({ key: otomatis })
            }}
            placeholder={keCamelCase(column.label) || 'tekananDarah'}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-2">
            Tipe
          </label>
          <Select
            value={column.type}
            disabled={disabled}
            onChange={(e) => {
              const type = e.target.value as TipeKolomGroup
              const patch: Partial<GroupColumnDefinition> = { type }
              if (!TIPE_BUTUH_OPSI.includes(type)) {
                patch.options = []
                patch.optionItems = []
              }
              if (
                column.optionSourceType &&
                !tipeBolehPakaiSumber({
                  tipe: type,
                  type: column.optionSourceType,
                  key: column.optionSourceKey ?? null,
                })
              ) {
                patch.optionSourceType = null
                patch.optionSourceKey = null
              }
              onUpdateColumn(patch)
            }}
          >
            {TIPE_KOLOM_GROUP.map((type) => (
              <option key={type} value={type}>
                {TIPE_FIELD_LABELS[type]}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-2">
            Placeholder (opsional)
          </label>
          <Input
            value={column.placeholder ?? ''}
            disabled={disabled}
            onChange={(e) => onUpdateColumn({ placeholder: e.target.value })}
            placeholder="Contoh: 120/80"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-2">
            Catatan untuk petugas (opsional)
          </label>
          <Textarea
            value={column.description ?? ''}
            disabled={disabled}
            onChange={(e) => onUpdateColumn({ description: e.target.value })}
            placeholder="Petunjuk isi..."
            rows={2}
          />
        </div>

        {(needsOptions || column.type === 'text') && (
          <FieldOpsiEditor
            tipe={column.type}
            optionSourceType={column.optionSourceType ?? null}
            optionSourceKey={column.optionSourceKey ?? null}
            opsi={opsiTerstruktur.map((o, idx) => ({
              id: String(idx),
              label: o.label,
              value: o.value,
              aktif: o.aktif ?? true,
            }))}
            disabled={disabled}
            kunciOptionSource={kunci.optionSource}
            onSetSumber={(type, key) =>
              onUpdateColumn({
                optionSourceType: type,
                optionSourceKey: key,
                ...(type ? { options: [], optionItems: [] } : {}),
              })
            }
            onAddOpsi={() =>
              simpanOpsi([
                ...opsiTerstruktur,
                { value: '', label: '', aktif: true },
              ])
            }
            onUpdateOpsi={(id, patch) => {
              const targetIdx = Number(id)
              simpanOpsi(
                opsiTerstruktur.map((item, i) =>
                  i === targetIdx ? { ...item, ...patch } : item,
                ),
              )
            }}
            onDeleteOpsi={(id) => {
              const targetIdx = Number(id)
              simpanOpsi(opsiTerstruktur.filter((_, i) => i !== targetIdx))
            }}
          />
        )}

        {!disabled ? (
          <div className="border-t border-line pt-2">
            <Button
              size="sm"
              variant="danger"
              className="w-full"
              onClick={onDeleteColumn}
            >
              Hapus Field
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
