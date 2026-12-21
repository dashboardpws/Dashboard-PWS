import { useCallback, useState, useMemo } from 'react'
import { buildFormBuilder } from '@/lib/api/server-fns'
import type { DefinisiVersi } from './use-form-builder'
import {
  TIPE_FIELD_LABELS,
  TIPE_FIELD_TERSEDIA,
} from '@/components/kelola/builder/types'
import type {
  DraftFormDocument,
  DraftSection,
  DraftField,
  DraftOpsi,
  SelectedItem,
  PaletteItem,
  TipeFieldEditor,
  BuildFormVersionResult,
} from '@/components/kelola/builder/types'
import type { DragEndEvent } from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import { move } from '@dnd-kit/helpers'
import { flattenDatar } from '@/components/kelola/builder/flat-tree'
import {
  TIPE_BUTUH_OPSI,
  keCamelCase,
} from '@/lib/service/form-builder/validasi'
import { tipeBolehPakaiSumber } from '@/lib/service/form-builder/sumber-opsi'
import {
  cariTemplate,
  presetDariTemplate,
} from '@/lib/service/form-builder/template-field'
import type { PresetField } from '@/lib/service/form-builder/template-field'
import { useToast } from '@/providers/toast'
import {
  bolehDiDalamGroup,
  buatKeyKolomUnik,
  buatKolomDariPalette,
  buatKolomDariTemplate,
  hapusKolomGroup,
  kolomGroupDefault,
  snapKolomKeGroup,
  terapkanPresetBaris,
  ubahSpanKolomGroup,
} from '@/lib/form-builder/group-columns'
import type {
  GroupColumnDefinition,
  GroupColumnSpan,
  SnapTargetGroup,
} from '@/lib/form-builder/group-columns'
import { normalisasiPayloadBuild } from '@/components/kelola/builder/payload-build'
import { cariSectionTargetUntukPalette } from '@/components/kelola/builder/drag-target'
import {
  susunUlangFieldSetelahDrag,
  susunUlangSectionSetelahDrag,
} from '@/components/kelola/builder/drag-reorder'

function generateClientId(): string {
  return crypto.randomUUID()
}

function createEmptyOpsi(tipe: TipeFieldEditor): DraftOpsi[] {
  if (TIPE_BUTUH_OPSI.includes(tipe)) {
    return [{ clientId: generateClientId(), value: '', label: '', aktif: true }]
  }
  return []
}

function createDefaultField(
  sectionClientId: string,
  preset?: Partial<PresetField>,
): DraftField {
  const tipe = preset?.tipe ?? 'text'
  return {
    id: null,
    clientId: generateClientId(),
    sectionClientId,
    nama: preset?.nama ?? '',
    label: preset?.label ?? '',
    tipe,
    wajib: false,
    aktif: true,
    placeholder: null,
    deskripsi: null,
    jumlahKolom: tipe === 'group' ? 0 : null,
    groupColumns: tipe === 'group' ? [] : undefined,
    bucket: null,
    optionSourceType: preset?.optionSourceType ?? null,
    optionSourceKey: preset?.optionSourceKey ?? null,
    opsi: preset?.opsi ?? createEmptyOpsi(tipe),
  }
}

function createDefaultSection(): DraftSection {
  return {
    id: null,
    clientId: generateClientId(),
    nama: 'Section baru',
    deskripsi: null,
    aktif: true,
  }
}

function definisiToDraft(definisi: DefinisiVersi): DraftFormDocument {
  const sections: DraftSection[] = definisi.sections.map((s) => ({
    id: s.id,
    clientId: s.id,
    nama: s.nama,
    deskripsi: s.deskripsi,
    aktif: s.aktif,
  }))

  const fields: DraftField[] = definisi.sections.flatMap((section) =>
    section.fields.map((f) => ({
      id: f.id,
      clientId: f.id,
      sectionClientId: section.id,
      nama: f.nama,
      label: f.label,
      tipe: f.tipe,
      wajib: f.wajib,
      aktif: f.aktif,
      placeholder: f.placeholder,
      deskripsi: f.deskripsi,
      jumlahKolom: f.jumlahKolom,
      groupColumns:
        f.groupColumns ??
        (f.tipe === 'group'
          ? kolomGroupDefault(f.jumlahKolom ?? 1)
          : undefined),
      bucket: f.bucket ?? null,
      optionSourceType: f.optionSourceType ?? null,
      optionSourceKey: f.optionSourceKey ?? null,
      opsi: f.opsi.map((o, i) => ({
        clientId: o.id || `opsi-${f.id}-${i}`,
        value: o.value || '',
        label: o.label || '',
        aktif: o.aktif,
      })),
    })),
  )

  return {
    formVersionId: definisi.id,
    sections,
    fields,
    rulesAutofill: definisi.rulesAutofill,
    rulesVisibilitas: definisi.rulesVisibilitas,
  }
}

interface UseFormBuilderDraftReturn {
  document: DraftFormDocument | null
  flatTree: ReturnType<typeof flattenDatar>
  selectedItem: SelectedItem
  setSelectedItem: (item: SelectedItem) => void
  palette: PaletteItem[]
  saving: boolean
  buildError: string | null
  loadDocument: (definisi: DefinisiVersi) => void
  clearDocument: () => void
  addSection: () => string
  deleteSection: (clientId: string) => void
  addField: (sectionClientId: string, preset?: Partial<PresetField>) => string
  deleteField: (clientId: string) => void
  updateSection: (clientId: string, patch: Partial<DraftSection>) => void
  updateField: (clientId: string, patch: Partial<DraftField>) => void
  addOpsi: (fieldClientId: string) => void
  setSumberOpsi: (
    fieldClientId: string,
    type: string | null,
    key: string | null,
  ) => void
  setRulesAutofill: (
    rules: NonNullable<DraftFormDocument['rulesAutofill']>,
  ) => void
  setRulesVisibilitas: (
    rules: NonNullable<DraftFormDocument['rulesVisibilitas']>,
  ) => void
  updateOpsi: (
    fieldClientId: string,
    opsiClientId: string,
    patch: Partial<DraftOpsi>,
  ) => void
  deleteOpsi: (fieldClientId: string, opsiClientId: string) => void
  addGroupColumn: (
    fieldClientId: string,
    column: GroupColumnDefinition,
    snap?: SnapTargetGroup,
  ) => void
  updateGroupColumn: (
    fieldClientId: string,
    columnKey: string,
    patch: Partial<GroupColumnDefinition>,
  ) => void
  deleteGroupColumn: (fieldClientId: string, columnKey: string) => void
  resizeGroupColumn: (
    fieldClientId: string,
    columnKey: string,
    span: GroupColumnSpan,
  ) => void
  applyGroupRowPreset: (
    fieldClientId: string,
    rowIndex: number,
    spans: readonly GroupColumnSpan[],
  ) => void
  handleDragEnd: (event: DragEndEvent) => void
  buildForm: (
    overrideVersionId?: string,
  ) => Promise<BuildFormVersionResult | null>
}

export function useFormBuilderDraft(): UseFormBuilderDraftReturn {
  const toast = useToast()
  const [document, setDocument] = useState<DraftFormDocument | null>(null)
  const [selectedItem, setSelectedItem] = useState<SelectedItem>(null)
  const [saving, setSaving] = useState(false)
  const [buildError, setBuildError] = useState<string | null>(null)

  const palette = useMemo<PaletteItem[]>(
    () =>
      TIPE_FIELD_TERSEDIA.map((t) => ({
        tipe: t,
        label: TIPE_FIELD_LABELS[t],
        icon: t,
      })),
    [],
  )

  const flatTree = useMemo(
    () => (document ? flattenDatar(document.sections, document.fields) : []),
    [document],
  )

  const loadDocument = useCallback((definisi: DefinisiVersi) => {
    setDocument(definisiToDraft(definisi))
    setSelectedItem(null)
    setBuildError(null)
  }, [])

  const clearDocument = useCallback(() => {
    setDocument(null)
    setSelectedItem(null)
    setBuildError(null)
  }, [])

  const updateDocument = useCallback(
    (updater: (doc: DraftFormDocument) => DraftFormDocument) => {
      setDocument((prev) => (prev ? updater(prev) : null))
    },
    [],
  )

  const addSection = useCallback(() => {
    const clientId = generateClientId()
    updateDocument((doc) => ({
      ...doc,
      sections: [...doc.sections, { ...createDefaultSection(), clientId }],
    }))
    return clientId
  }, [updateDocument])

  const deleteSection = useCallback(
    (clientId: string) => {
      updateDocument((doc) => {
        const fieldIds = new Set(
          doc.fields
            .filter((field) => field.sectionClientId === clientId)
            .map((field) => field.clientId),
        )
        return {
          ...doc,
          sections: doc.sections.filter((s) => s.clientId !== clientId),
          fields: doc.fields.filter((f) => f.sectionClientId !== clientId),
          rulesAutofill: (doc.rulesAutofill ?? []).filter(
            (rule) =>
              !fieldIds.has(rule.triggerFieldId) &&
              !fieldIds.has(rule.targetFieldId),
          ),
          rulesVisibilitas: (doc.rulesVisibilitas ?? []).filter(
            (rule) =>
              rule.targetId !== clientId &&
              !fieldIds.has(rule.triggerFieldId) &&
              !(rule.targetType === 'field' && fieldIds.has(rule.targetId)),
          ),
        }
      })
      setSelectedItem(null)
    },
    [updateDocument],
  )

  const addField = useCallback(
    (sectionClientId: string, preset?: Partial<PresetField>) => {
      const clientId = generateClientId()
      updateDocument((doc) => ({
        ...doc,
        fields: [
          ...doc.fields,
          { ...createDefaultField(sectionClientId, preset), clientId },
        ],
      }))
      return clientId
    },
    [updateDocument],
  )

  const deleteField = useCallback(
    (clientId: string) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.filter((f) => f.clientId !== clientId),
        rulesAutofill: (doc.rulesAutofill ?? []).filter(
          (rule) =>
            rule.triggerFieldId !== clientId && rule.targetFieldId !== clientId,
        ),
        rulesVisibilitas: (doc.rulesVisibilitas ?? []).filter(
          (rule) =>
            rule.triggerFieldId !== clientId &&
            !(rule.targetType === 'field' && rule.targetId === clientId),
        ),
      }))
      setSelectedItem((prev) =>
        (prev?.type === 'field' && prev.clientId === clientId) ||
        (prev?.type === 'group-column' && prev.fieldClientId === clientId)
          ? null
          : prev,
      )
    },
    [updateDocument],
  )

  const updateSection = useCallback(
    (clientId: string, patch: Partial<DraftSection>) => {
      updateDocument((doc) => ({
        ...doc,
        sections: doc.sections.map((s) =>
          s.clientId === clientId ? { ...s, ...patch } : s,
        ),
      }))
    },
    [updateDocument],
  )

  const updateField = useCallback(
    (clientId: string, patch: Partial<DraftField>) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) =>
          f.clientId === clientId ? { ...f, ...patch } : f,
        ),
      }))
    },
    [updateDocument],
  )

  const addOpsi = useCallback(
    (fieldClientId: string) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) =>
          f.clientId === fieldClientId
            ? {
                ...f,
                opsi: [
                  ...f.opsi,
                  {
                    clientId: generateClientId(),
                    value: '',
                    label: '',
                    aktif: true,
                  },
                ],
              }
            : f,
        ),
      }))
    },
    [updateDocument],
  )

  const updateOpsi = useCallback(
    (
      fieldClientId: string,
      opsiClientId: string,
      patch: Partial<DraftOpsi>,
    ) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) =>
          f.clientId === fieldClientId
            ? {
                ...f,
                opsi: f.opsi.map((o) =>
                  o.clientId === opsiClientId ? { ...o, ...patch } : o,
                ),
              }
            : f,
        ),
      }))
    },
    [updateDocument],
  )

  const setSumberOpsi = useCallback(
    (fieldClientId: string, type: string | null, key: string | null) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) => {
          if (f.clientId !== fieldClientId) return f

          const boleh = type
            ? tipeBolehPakaiSumber({ tipe: f.tipe, type, key })
            : true
          if (!boleh) return f

          return {
            ...f,
            optionSourceType: type,
            optionSourceKey: key,
            opsi: [],
          }
        }),
      }))
    },
    [updateDocument],
  )

  const setRulesAutofill = useCallback(
    (rules: NonNullable<DraftFormDocument['rulesAutofill']>) => {
      updateDocument((doc) => ({ ...doc, rulesAutofill: rules }))
    },
    [updateDocument],
  )

  const setRulesVisibilitas = useCallback(
    (rules: NonNullable<DraftFormDocument['rulesVisibilitas']>) => {
      updateDocument((doc) => ({ ...doc, rulesVisibilitas: rules }))
    },
    [updateDocument],
  )

  const deleteOpsi = useCallback(
    (fieldClientId: string, opsiClientId: string) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) =>
          f.clientId === fieldClientId
            ? { ...f, opsi: f.opsi.filter((o) => o.clientId !== opsiClientId) }
            : f,
        ),
      }))
    },
    [updateDocument],
  )

  const addGroupColumn = useCallback(
    (
      fieldClientId: string,
      column: GroupColumnDefinition,
      snap?: SnapTargetGroup,
    ) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) => {
          if (f.clientId !== fieldClientId || f.tipe !== 'group') return f
          const current = f.groupColumns ?? []
          const target: SnapTargetGroup =
            snap ??
            (current.length === 0
              ? { posisi: 'kosong' }
              : {
                  posisi: 'bawah',
                  rowIndex: Math.max(0, ...current.map((c) => c.row ?? 0)),
                })
          const nextCols = snapKolomKeGroup(current, column, target)
          return {
            ...f,
            groupColumns: nextCols,
            jumlahKolom: nextCols.length,
          }
        }),
      }))
      setSelectedItem({
        type: 'group-column',
        fieldClientId,
        columnKey: column.key,
      })
    },
    [updateDocument],
  )

  const updateGroupColumn = useCallback(
    (
      fieldClientId: string,
      columnKey: string,
      patch: Partial<GroupColumnDefinition>,
    ) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) => {
          if (f.clientId !== fieldClientId || f.tipe !== 'group') return f
          const nextCols = (f.groupColumns ?? []).map((col) =>
            col.key === columnKey ? { ...col, ...patch } : col,
          )
          return {
            ...f,
            groupColumns: nextCols,
            jumlahKolom: nextCols.length,
          }
        }),
      }))
      if (patch.key && patch.key !== columnKey) {
        setSelectedItem((prev) =>
          prev?.type === 'group-column' &&
          prev.fieldClientId === fieldClientId &&
          prev.columnKey === columnKey
            ? { type: 'group-column', fieldClientId, columnKey: patch.key! }
            : prev,
        )
      }
    },
    [updateDocument],
  )

  const deleteGroupColumn = useCallback(
    (fieldClientId: string, columnKey: string) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) => {
          if (f.clientId !== fieldClientId || f.tipe !== 'group') return f
          const nextCols = hapusKolomGroup(f.groupColumns ?? [], columnKey)
          return {
            ...f,
            groupColumns: nextCols,
            jumlahKolom: nextCols.length,
          }
        }),
      }))
      setSelectedItem((prev) =>
        prev?.type === 'group-column' &&
        prev.fieldClientId === fieldClientId &&
        prev.columnKey === columnKey
          ? { type: 'field', clientId: fieldClientId }
          : prev,
      )
    },
    [updateDocument],
  )

  const resizeGroupColumn = useCallback(
    (fieldClientId: string, columnKey: string, span: GroupColumnSpan) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) => {
          if (f.clientId !== fieldClientId || f.tipe !== 'group') return f
          const nextCols = ubahSpanKolomGroup(
            f.groupColumns ?? [],
            columnKey,
            span,
          )
          return {
            ...f,
            groupColumns: nextCols,
            jumlahKolom: nextCols.length,
          }
        }),
      }))
    },
    [updateDocument],
  )

  const applyGroupRowPreset = useCallback(
    (
      fieldClientId: string,
      rowIndex: number,
      spans: readonly GroupColumnSpan[],
    ) => {
      updateDocument((doc) => ({
        ...doc,
        fields: doc.fields.map((f) => {
          if (f.clientId !== fieldClientId || f.tipe !== 'group') return f
          const nextCols = terapkanPresetBaris(
            f.groupColumns ?? [],
            rowIndex,
            spans,
          )
          return {
            ...f,
            groupColumns: nextCols,
            jumlahKolom: nextCols.length,
          }
        }),
      }))
    },
    [updateDocument],
  )

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (event.canceled || !document) return
      const { source, target } = event.operation
      if (!source || !target) return

      const sourceId = String(source.id)
      const sourceData = source.data as {
        kind?: string
        clientId?: string
        fieldType?: TipeFieldEditor
        fieldClientId?: string
        columnKey?: string
      }
      const targetData = target.data as {
        kind?: string
        clientId?: string
        fieldClientId?: string
        snap?: SnapTargetGroup
      }

      if (
        targetData.kind === 'group-snap' &&
        targetData.fieldClientId &&
        targetData.snap
      ) {
        const groupField = document.fields.find(
          (f) => f.clientId === targetData.fieldClientId && f.tipe === 'group',
        )
        if (!groupField) return

        const existing = groupField.groupColumns ?? []
        const existingKeys = new Set(existing.map((c) => c.key))

        if (
          sourceData.kind === 'palette' &&
          sourceData.fieldType &&
          bolehDiDalamGroup(sourceData.fieldType)
        ) {
          const baru = buatKolomDariPalette(sourceData.fieldType, existingKeys)
          addGroupColumn(groupField.clientId, baru, targetData.snap)
          return
        }

        if (sourceData.kind === 'template') {
          const template = cariTemplate(sourceId)
          if (!template) return
          const baru = buatKolomDariTemplate(template, existingKeys)
          if (!baru) return
          addGroupColumn(groupField.clientId, baru, targetData.snap)
          return
        }

        if (
          sourceData.kind === 'group-column' &&
          sourceData.fieldClientId &&
          sourceData.columnKey
        ) {
          if (sourceData.fieldClientId === groupField.clientId) {
            const sumber = existing.find((c) => c.key === sourceData.columnKey)
            if (!sumber) return
            const nextCols = snapKolomKeGroup(existing, sumber, targetData.snap)
            updateField(groupField.clientId, {
              groupColumns: nextCols,
              jumlahKolom: nextCols.length,
            })
            setSelectedItem({
              type: 'group-column',
              fieldClientId: groupField.clientId,
              columnKey: sumber.key,
            })
            return
          }

          const sourceGroup = document.fields.find(
            (f) =>
              f.clientId === sourceData.fieldClientId && f.tipe === 'group',
          )
          const sumber = sourceGroup?.groupColumns?.find(
            (c) => c.key === sourceData.columnKey,
          )
          if (!sourceGroup || !sumber) return

          const keyBaru = buatKeyKolomUnik(sumber.key, existingKeys)
          const pindah = { ...sumber, key: keyBaru }
          const sisaAsal = hapusKolomGroup(
            sourceGroup.groupColumns ?? [],
            sumber.key,
          )
          const nextTujuan = snapKolomKeGroup(existing, pindah, targetData.snap)
          updateDocument((doc) => ({
            ...doc,
            fields: doc.fields.map((f) => {
              if (f.clientId === sourceGroup.clientId) {
                return {
                  ...f,
                  groupColumns: sisaAsal,
                  jumlahKolom: sisaAsal.length,
                }
              }
              if (f.clientId === groupField.clientId) {
                return {
                  ...f,
                  groupColumns: nextTujuan,
                  jumlahKolom: nextTujuan.length,
                }
              }
              return f
            }),
          }))
          setSelectedItem({
            type: 'group-column',
            fieldClientId: groupField.clientId,
            columnKey: pindah.key,
          })
          return
        }

        if (
          sourceData.kind === 'field' &&
          sourceData.clientId &&
          sourceData.clientId !== groupField.clientId
        ) {
          const sourceField = document.fields.find(
            (f) => f.clientId === sourceData.clientId,
          )
          if (!sourceField || !bolehDiDalamGroup(sourceField.tipe)) return
          const keyBaru = buatKeyKolomUnik(
            sourceField.nama || sourceField.label || sourceField.tipe,
            existingKeys,
          )
          const opsiItems = sourceField.opsi
            .filter((o) => o.aktif && (o.label.trim() || o.value.trim()))
            .map((o) => {
              const labelOpsi = o.label.trim()
              const valueOpsi = o.value.trim() || keCamelCase(labelOpsi)
              return {
                value: valueOpsi || labelOpsi,
                label: labelOpsi || valueOpsi,
                aktif: true,
              }
            })
          const opsiLabel = opsiItems.map((o) => o.value)
          const baru: GroupColumnDefinition = {
            key: keyBaru,
            label:
              sourceField.label.trim() || sourceField.nama.trim() || 'Field',
            type: sourceField.tipe,
            options:
              !sourceField.optionSourceType &&
              (sourceField.tipe === 'select' || sourceField.tipe === 'radio')
                ? opsiLabel.length > 0
                  ? opsiLabel
                  : ['Pilihan 1', 'Pilihan 2']
                : opsiLabel,
            optionItems: opsiItems,
            optionSourceType: sourceField.optionSourceType,
            optionSourceKey: sourceField.optionSourceKey,
            required: sourceField.wajib,
            active: sourceField.aktif,
            placeholder: sourceField.placeholder,
            description: sourceField.deskripsi,
            span: 12,
          }
          const nextCols = snapKolomKeGroup(existing, baru, targetData.snap)
          updateDocument((doc) => ({
            ...doc,
            fields: doc.fields
              .filter((f) => f.clientId !== sourceField.clientId)
              .map((f) =>
                f.clientId === groupField.clientId
                  ? {
                      ...f,
                      groupColumns: nextCols,
                      jumlahKolom: nextCols.length,
                    }
                  : f,
              ),
            rulesAutofill: (doc.rulesAutofill ?? []).filter(
              (rule) =>
                rule.triggerFieldId !== sourceField.clientId &&
                rule.targetFieldId !== sourceField.clientId,
            ),
            rulesVisibilitas: (doc.rulesVisibilitas ?? []).filter(
              (rule) =>
                rule.triggerFieldId !== sourceField.clientId &&
                !(
                  rule.targetType === 'field' &&
                  rule.targetId === sourceField.clientId
                ),
            ),
          }))
          setSelectedItem({
            type: 'group-column',
            fieldClientId: groupField.clientId,
            columnKey: baru.key,
          })
          return
        }

        return
      }

      if (sourceData.kind === 'group-column') return

      if (sourceData.kind === 'palette' || sourceData.kind === 'template') {
        const targetSection = cariSectionTargetUntukPalette(
          targetData,
          document.sections,
          document.fields,
        )
        if (!targetSection) return

        const preset =
          sourceData.kind === 'template'
            ? (() => {
                const template = cariTemplate(sourceId)
                return template ? presetDariTemplate(template) : null
              })()
            : {
                nama: '',
                label: '',
                tipe: sourceData.fieldType ?? 'text',
                optionSourceType: null,
                optionSourceKey: null,
                opsi: [],
              }

        if (!preset) return
        const newClientId = addField(targetSection, preset)
        setSelectedItem({ type: 'field', clientId: newClientId })
        return
      }

      if (!isSortable(source)) return
      const kind =
        sourceData.kind ??
        (document.fields.some((f) => f.clientId === sourceId)
          ? 'field'
          : 'section')

      if (kind === 'field') {
        const groups: Record<string, string[]> = {}
        for (const f of document.fields) {
          ;(groups[f.sectionClientId] ??= []).push(f.clientId)
        }
        const moved = move(groups, event)
        const newFields = susunUlangFieldSetelahDrag(
          document.sections,
          document.fields,
          moved,
        )
        setDocument({ ...document, fields: newFields })
        return
      }

      const urutan = document.sections.map((s) => s.clientId)
      const movedSections = move({ sections: urutan }, event).sections
      const newSections = susunUlangSectionSetelahDrag(
        document.sections,
        movedSections,
      )
      setDocument({ ...document, sections: newSections })
    },
    [
      document,
      addField,
      addGroupColumn,
      setSelectedItem,
      updateDocument,
      updateField,
    ],
  )

  const buildForm = useCallback(
    async (
      overrideVersionId?: string,
    ): Promise<BuildFormVersionResult | null> => {
      if (!document) {
        setBuildError('Tidak ada form untuk disimpan.')
        return null
      }

      setSaving(true)
      setBuildError(null)

      try {
        const targetDoc = overrideVersionId
          ? { ...document, formVersionId: overrideVersionId }
          : document
        const payload = normalisasiPayloadBuild(targetDoc)

        const result = await buildFormBuilder({ data: payload })
        toast(
          overrideVersionId
            ? `Draft baru disimpan: ${result.jumlahSection} section, ${result.jumlahField} pertanyaan`
            : `Form disimpan: ${result.jumlahSection} section, ${result.jumlahField} pertanyaan`,
        )
        return result
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan form.'
        setBuildError(msg)
        toast(msg)
        return null
      } finally {
        setSaving(false)
      }
    },
    [document, toast],
  )

  return {
    document,
    flatTree,
    selectedItem,
    setSelectedItem,
    palette,
    saving,
    buildError,
    loadDocument,
    clearDocument,
    addSection,
    deleteSection,
    addField,
    deleteField,
    updateSection,
    updateField,
    addOpsi,
    updateOpsi,
    deleteOpsi,
    addGroupColumn,
    updateGroupColumn,
    deleteGroupColumn,
    resizeGroupColumn,
    applyGroupRowPreset,
    setSumberOpsi,
    setRulesAutofill,
    setRulesVisibilitas,
    handleDragEnd,
    buildForm,
  }
}
