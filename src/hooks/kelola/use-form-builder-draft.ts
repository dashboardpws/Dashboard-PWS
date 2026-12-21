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
import { TIPE_BUTUH_OPSI } from '@/lib/service/form-builder/validasi'
import {
  SUMBER_SUGGEST,
  tipeBolehPakaiSumber,
} from '@/lib/service/form-builder/sumber-opsi'
import {
  cariTemplate,
  presetDariTemplate,
} from '@/lib/service/form-builder/template-field'
import type { PresetField } from '@/lib/service/form-builder/template-field'
import { useToast } from '@/providers/toast'
import { kolomGroupDefault } from '@/lib/form-builder/group-columns'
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
    jumlahKolom: tipe === 'group' ? 2 : null,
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
        prev?.type === 'field' && prev.clientId === clientId ? null : prev,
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

          const skept = type === SUMBER_SUGGEST
          return {
            ...f,
            optionSourceType: type,
            optionSourceKey: skept ? null : key,
            opsi: skept ? f.opsi : [],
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
      }
      const targetData = target.data as { kind?: string; clientId?: string }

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
    [document, addField, setSelectedItem],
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
    setSumberOpsi,
    setRulesAutofill,
    setRulesVisibilitas,
    handleDragEnd,
    buildForm,
  }
}
