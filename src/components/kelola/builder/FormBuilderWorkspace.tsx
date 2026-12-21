import { useCallback, useEffect, useMemo, useState } from 'react'
import { DragDropProvider, DragOverlay } from '@dnd-kit/react'
import { Loader } from '@mantine/core'
import {
  Check,
  FolderPlus,
  Save,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  FlaskConical,
  Settings,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { PeringatanBox } from '@/components/shared'
import { BlockPalette } from './BlockPalette'
import { DragOverlayKonten } from './DragOverlayKonten'
import { SectionNode } from './SectionNode'
import { SettingsPanel } from './SettingsPanel'
import { SimulasiPreview } from '@/components/kelola/builder/preview/SimulasiPreview'
import { getOrphanFieldIds } from './flat-tree'
import { aturanForm } from '@/lib/form-builder/aturan-form-bawaan'
import {
  bolehDiDalamGroup,
  buatKolomDariPalette,
  buatKolomDariTemplate,
} from '@/lib/form-builder/group-columns'
import type { DraftFormDocument, DraftField } from './types'
import type {
  PresetField,
  TemplateField,
} from '@/lib/service/form-builder/template-field'
import { presetDariTemplate } from '@/lib/service/form-builder/template-field'
import type { useFormBuilderDraft } from '@/hooks/kelola/use-form-builder-draft'

interface FormBuilderWorkspaceProps {
  formVersionId: string
  namaForm: string
  bisaUbah: boolean
  bisaAktifkan?: boolean
  sedangAktif?: boolean
  kodeForm: string | null
  document: DraftFormDocument | null
  draft: Omit<
    ReturnType<typeof useFormBuilderDraft>,
    'document' | 'loadDocument' | 'clearDocument'
  >
  onSave: () => Promise<void>
  onActivate: () => Promise<void>
  activating?: boolean
}

export function FormBuilderWorkspace({
  formVersionId,
  namaForm,
  bisaUbah,
  bisaAktifkan = false,
  sedangAktif = false,
  kodeForm,
  document,
  draft,
  onSave,
  onActivate,
  activating = false,
}: FormBuilderWorkspaceProps) {
  const {
    flatTree,
    palette,
    saving,
    buildError,
    addSection,
    addField,
    handleDragEnd: dragEnd,
    setSelectedItem,
    updateSection,
    deleteSection,
    updateField,
    deleteField,
    addOpsi,
    updateOpsi,
    deleteOpsi,
    addGroupColumn,
    updateGroupColumn,
    deleteGroupColumn,
    applyGroupRowPreset,
    setSumberOpsi,
    setRulesAutofill,
    setRulesVisibilitas,
    selectedItem,
  } = draft

  const [paletteOpen, setPaletteOpen] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(true)
  const [simulasiMode, setSimulasiMode] = useState(false)
  const [mobilePanel, setMobilePanel] = useState<
    'components' | 'canvas' | 'settings'
  >('canvas')
  const [previewState, setPreviewState] = useState<{
    formVersionId: string
    values: Record<string, unknown>
  }>({ formVersionId, values: {} })

  const previewValues =
    previewState.formVersionId === formVersionId ? previewState.values : {}

  const setPreviewValue = useCallback(
    (fieldClientId: string, value: unknown) => {
      setPreviewState((current) => ({
        formVersionId,
        values: {
          ...(current.formVersionId === formVersionId ? current.values : {}),
          [fieldClientId]: value,
        },
      }))
    },
    [formVersionId],
  )

  const kunci = aturanForm(kodeForm).kunciEditor

  const paletteTersedia = useMemo(
    () =>
      kunci.tipe ? palette.filter((p) => kunci.tipe!.has(p.tipe)) : palette,
    [palette, kunci.tipe],
  )

  useEffect(() => {
    if (selectedItem) setSettingsOpen(true)
  }, [selectedItem])

  const orphanFieldCount = useMemo(
    () =>
      document
        ? getOrphanFieldIds(document.sections, document.fields).length
        : 0,
    [document],
  )

  const fieldsByClientId = useMemo(() => {
    const map = new Map<string, DraftField>()
    document?.fields.forEach((f) => map.set(f.clientId, f))
    return map
  }, [document])

  const hapusFieldJikaBoleh = useCallback(
    (clientId: string) => {
      const field = fieldsByClientId.get(clientId)
      if (field && kunci.namaFieldTidakBolehDihapus(field.nama)) return
      deleteField(clientId)
    },
    [fieldsByClientId, kunci, deleteField],
  )

  const handleAddField = useCallback(
    (sectionClientId: string) => {
      const newClientId = addField(sectionClientId, {
        nama: '',
        label: '',
        tipe: 'text',
      })
      setSelectedItem({ type: 'field', clientId: newClientId })
    },
    [addField, setSelectedItem],
  )

  const addFieldFromPalette = useCallback(
    (preset: Partial<PresetField>) => {
      if (!document) return

      const selectedSection =
        selectedItem?.type === 'section'
          ? selectedItem.clientId
          : selectedItem?.type === 'field'
            ? fieldsByClientId.get(selectedItem.clientId)?.sectionClientId
            : null
      const targetSection =
        selectedSection ?? document.sections[0]?.clientId ?? null
      const sectionClientId =
        targetSection ?? (!kunci.tambahSection ? addSection() : null)

      if (!sectionClientId) return

      const clientId = addField(sectionClientId, preset)
      setSelectedItem({ type: 'field', clientId })
      setMobilePanel('canvas')
    },
    [
      addField,
      addSection,
      document,
      fieldsByClientId,
      kunci.tambahSection,
      selectedItem,
      setSelectedItem,
    ],
  )

  const selectedGroupField = useMemo(() => {
    if (selectedItem?.type === 'group-column') {
      return fieldsByClientId.get(selectedItem.fieldClientId) ?? null
    }
    if (selectedItem?.type === 'field') {
      const f = fieldsByClientId.get(selectedItem.clientId)
      return f?.tipe === 'group' ? f : null
    }
    return null
  }, [selectedItem, fieldsByClientId])

  const handleAddPaletteField = useCallback(
    (item: (typeof palette)[number]) => {
      if (selectedGroupField && bolehDiDalamGroup(item.tipe)) {
        const existingKeys = new Set(
          (selectedGroupField.groupColumns ?? []).map((c) => c.key),
        )
        addGroupColumn(
          selectedGroupField.clientId,
          buatKolomDariPalette(item.tipe, existingKeys),
        )
        setMobilePanel('canvas')
        return
      }
      addFieldFromPalette({ tipe: item.tipe })
    },
    [addFieldFromPalette, addGroupColumn, palette, selectedGroupField],
  )

  const handleAddTemplate = useCallback(
    (template: TemplateField) => {
      if (selectedGroupField && bolehDiDalamGroup(template.tipe)) {
        const existingKeys = new Set(
          (selectedGroupField.groupColumns ?? []).map((c) => c.key),
        )
        const col = buatKolomDariTemplate(template, existingKeys)
        if (col) {
          addGroupColumn(selectedGroupField.clientId, col)
          setMobilePanel('canvas')
          return
        }
      }
      addFieldFromPalette(presetDariTemplate(template))
    },
    [addFieldFromPalette, addGroupColumn, selectedGroupField],
  )

  const handleAddSection = useCallback(() => {
    addSection()
  }, [addSection])

  const sedangSimpan = saving || activating

  const handleSimulasiMode = useCallback(() => {
    setSimulasiMode((v) => !v)
  }, [])

  const handleDragEnd = useCallback(
    (event: Parameters<NonNullable<typeof dragEnd>>[0]) => {
      if (simulasiMode) return
      dragEnd(event)
    },
    [simulasiMode, dragEnd],
  )

  return (
    <>
      <DragDropProvider onDragEnd={handleDragEnd}>
        {/* Wajib ada: tanpa DragOverlay, dnd-kit memindahkan node DOM milik React ke document.body saat drag sehingga hapus field setelah pindah section memicu error Node.removeChild. */}
        <DragOverlay className="pointer-events-none" dropAnimation={null}>
          {(source) => (
            <DragOverlayKonten source={source} document={document} />
          )}
        </DragOverlay>

        <div className="flex h-[calc(100dvh-72px)] min-h-[680px] flex-col max-md:h-[78dvh] max-md:min-h-96">
          <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
            {bisaUbah ? (
              <>
                {kunci.tambahSection ? null : (
                  <Button size="sm" variant="ghost" onClick={handleAddSection}>
                    <FolderPlus className="w-4 h-4" /> Tambah Section
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={simulasiMode ? 'primary' : 'default'}
                  onClick={handleSimulasiMode}
                  aria-pressed={simulasiMode}
                  title="Isi form seperti petugas untuk mencoba alurnya. Isian hanya lokal, tidak disimpan."
                >
                  <FlaskConical className="w-4 h-4" /> Simulasi
                </Button>
                <Button
                  size="sm"
                  variant={sedangAktif ? 'primary' : 'default'}
                  onClick={() => void onSave()}
                  disabled={sedangSimpan}
                >
                  <Save className="w-4 h-4" />{' '}
                  {sedangSimpan
                    ? sedangAktif
                      ? 'Membuat draft baru...'
                      : 'Menyimpan...'
                    : sedangAktif
                      ? 'Simpan sebagai Draft Baru'
                      : 'Save'}
                </Button>
                {sedangAktif ? (
                  <span
                    aria-disabled="true"
                    className="inline-flex min-h-11 select-none items-center gap-1.5 rounded-[6px] border border-accent-border bg-accent-light px-3.5 text-sm font-semibold text-accent"
                  >
                    <Check className="h-4 w-4" /> Aktif
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="export"
                    onClick={() => void onActivate()}
                    disabled={!bisaAktifkan || sedangSimpan}
                  >
                    Aktifkan
                  </Button>
                )}
              </>
            ) : (
              <Button size="sm" variant="ghost" disabled>
                Hanya versi draft atau aktif yang bisa disunting
              </Button>
            )}
          </div>

          <div
            className="mb-2 grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1 md:hidden"
            role="tablist"
            aria-label="Panel Form Builder"
          >
            {(
              [
                ['components', 'Komponen', FolderPlus],
                ['canvas', 'Canvas', Eye],
                ['settings', 'Pengaturan', Settings],
              ] as const
            ).map(([key, label, Icon]) => (
              <Button
                key={key}
                size="sm"
                variant={mobilePanel === key ? 'primary' : 'ghost'}
                className="w-full px-2 text-[11px]"
                onClick={() => setMobilePanel(key)}
                role="tab"
                aria-selected={mobilePanel === key}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </Button>
            ))}
          </div>

          {buildError && (
            <PeringatanBox className="mb-3" align="center">
              {buildError}
            </PeringatanBox>
          )}

          {orphanFieldCount > 0 && (
            <PeringatanBox className="mb-3" align="center">
              {`${orphanFieldCount} field yatim (section hilang) ditemukan. Pindahkan sebelum disimpan.`}
            </PeringatanBox>
          )}

          <div className="flex min-h-0 flex-1 overflow-hidden max-md:flex-col">
            {paletteOpen || mobilePanel === 'components' ? (
              <div
                className={`relative flex shrink-0 max-md:min-h-0 max-md:flex-1 max-md:flex-col ${mobilePanel !== 'components' ? 'max-md:hidden' : ''}`}
              >
                <BlockPalette
                  items={paletteTersedia}
                  disabled={!bisaUbah}
                  onAddField={handleAddPaletteField}
                  onAddTemplate={handleAddTemplate}
                />
                <button
                  type="button"
                  onClick={() => setPaletteOpen(false)}
                  title="Liput panel Komponen"
                  className="absolute top-2 -right-3 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-sm hover:border-accent-border hover:text-ink max-md:hidden"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title="Buka panel Komponen"
                className="shrink-0 w-8 flex flex-col items-center gap-2 border-r border-line bg-surface-2 py-3 text-muted hover:text-ink"
              >
                <ChevronsRight className="w-4 h-4" />
                <span
                  className="text-[10px] font-semibold uppercase tracking-wide"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  Komponen
                </span>
              </button>
            )}

            <div
              className={`flex min-w-0 flex-1 flex-col overflow-hidden ${mobilePanel !== 'canvas' ? 'max-md:hidden' : ''}`}
            >
              <div className="flex-1 overflow-y-auto bg-surface-2/70 p-3 md:p-5">
                {document ? (
                  <div className="mx-auto min-h-full max-w-3xl rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6 md:p-8">
                    <div className="mb-5 border-b border-line pb-3.5">
                      <h2 className="text-lg font-bold text-ink">{namaForm}</h2>
                      <p className="mt-1 text-xs text-muted">
                        Nilai yang dicoba di sini hanya sementara.
                      </p>
                    </div>
                    {document.sections.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-line bg-surface-2/60 px-5 py-10 text-center">
                        <FolderPlus className="mx-auto mb-3 h-9 w-9 text-muted opacity-60" />
                        <p className="text-sm font-semibold text-ink">
                          Canvas masih kosong
                        </p>
                        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
                          {kunci.tambahSection
                            ? 'Form ini memakai section tetap. Pilih section yang tersedia untuk menambahkan pertanyaan.'
                            : 'Tambahkan section atau klik komponen di panel Komponen untuk mulai menyusun form.'}
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-5">
                        {document.sections.map((section, sectionIdx) => (
                          <SectionNode
                            key={section.clientId}
                            section={section}
                            flatTree={flatTree}
                            index={sectionIdx}
                            disabled={!bisaUbah}
                            isSelected={
                              selectedItem?.type === 'section' &&
                              selectedItem.clientId === section.clientId
                            }
                            fieldsByClientId={fieldsByClientId}
                            onSelect={(clientId) =>
                              setSelectedItem({ type: 'section', clientId })
                            }
                            onSelectField={(clientId) =>
                              setSelectedItem({ type: 'field', clientId })
                            }
                            onDeselectField={() => setSelectedItem(null)}
                            selectedFieldClientId={
                              selectedItem?.type === 'field'
                                ? selectedItem.clientId
                                : null
                            }
                            selectedGroupColumn={
                              selectedItem?.type === 'group-column'
                                ? {
                                    fieldClientId: selectedItem.fieldClientId,
                                    columnKey: selectedItem.columnKey,
                                  }
                                : null
                            }
                            previewValues={previewValues}
                            onPreviewChange={setPreviewValue}
                            onAddField={handleAddField}
                            onUpdateSection={updateSection}
                            onDeleteSection={
                              kunci.sectionTidakBolehDihapus(section.nama)
                                ? undefined
                                : deleteSection
                            }
                            onDeleteField={hapusFieldJikaBoleh}
                            onSelectGroupColumn={(fieldClientId, columnKey) =>
                              setSelectedItem({
                                type: 'group-column',
                                fieldClientId,
                                columnKey,
                              })
                            }
                            onDeleteGroupColumn={deleteGroupColumn}
                            onApplyGroupRowPreset={applyGroupRowPreset}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex min-h-60 flex-col items-center justify-center gap-3 py-12 text-center">
                    <Loader size="md" color="teal" />
                    <p className="text-base font-medium text-ink">
                      Memuat isi form…
                    </p>
                  </div>
                )}
              </div>
            </div>

            {settingsOpen || mobilePanel === 'settings' ? (
              <div
                className={`relative flex shrink-0 ${mobilePanel !== 'settings' ? 'max-md:hidden' : 'max-md:min-h-0 max-md:flex-1'}`}
              >
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  title="Liput panel Pengaturan"
                  className="absolute top-2 -left-3 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-sm hover:border-accent-border hover:text-ink max-md:hidden"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
                <SettingsPanel
                  selectedItem={selectedItem}
                  onClose={() => setSelectedItem(null)}
                  onSelectItem={setSelectedItem}
                  document={document}
                  kunci={kunci}
                  updateSection={updateSection}
                  deleteSection={deleteSection}
                  updateField={updateField}
                  deleteField={deleteField}
                  addOpsi={addOpsi}
                  updateOpsi={updateOpsi}
                  deleteOpsi={deleteOpsi}
                  updateGroupColumn={updateGroupColumn}
                  deleteGroupColumn={deleteGroupColumn}
                  setSumberOpsi={setSumberOpsi}
                  rulesAutofill={document?.rulesAutofill ?? []}
                  rulesVisibilitas={document?.rulesVisibilitas ?? []}
                  setRulesAutofill={setRulesAutofill}
                  setRulesVisibilitas={setRulesVisibilitas}
                  disabled={!bisaUbah}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title="Buka panel Pengaturan"
                className="flex w-8 shrink-0 flex-col items-center gap-2 border-l border-line bg-surface-2 py-3 text-muted hover:text-ink max-md:hidden"
              >
                <ChevronsLeft className="w-4 h-4" />
                <span
                  className="text-[10px] font-semibold uppercase tracking-wide"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  Pengaturan
                </span>
              </button>
            )}
          </div>
        </div>
      </DragDropProvider>

      <SimulasiPreview
        isOpen={simulasiMode}
        document={document}
        onClose={() => setSimulasiMode(false)}
      />
    </>
  )
}
