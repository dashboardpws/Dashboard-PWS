import { useSortable } from '@dnd-kit/react/sortable'
import { Plus, Trash2, GripVertical } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import type { DraftSection, FlatNode, DraftField } from './types'
import type { GroupColumnSpan } from '@/lib/form-builder/group-columns'
import { SECTION_GROUP } from './flat-tree'
import { FieldNode } from './FieldNode'

interface Props {
  section: DraftSection
  flatTree: FlatNode[]
  index: number
  disabled?: boolean
  isSelected: boolean
  fieldsByClientId: Map<string, DraftField>
  onSelect: (clientId: string) => void
  onSelectField: (clientId: string) => void
  onDeselectField: () => void
  selectedFieldClientId: string | null
  selectedGroupColumn?: { fieldClientId: string; columnKey: string } | null
  previewValues: Record<string, unknown>
  onPreviewChange: (fieldClientId: string, value: unknown) => void
  onAddField: (sectionClientId: string) => void
  onUpdateSection: (clientId: string, patch: Partial<DraftSection>) => void
  onDeleteSection?: (clientId: string) => void
  onDeleteField?: (clientId: string) => void
  onSelectGroupColumn?: (fieldClientId: string, columnKey: string) => void
  onDeleteGroupColumn?: (fieldClientId: string, columnKey: string) => void
  onApplyGroupRowPreset?: (
    fieldClientId: string,
    rowIndex: number,
    spans: readonly GroupColumnSpan[],
  ) => void
}

export function SectionNode({
  section,
  flatTree,
  index,
  disabled,
  isSelected,
  fieldsByClientId,
  onSelect,
  onSelectField,
  onDeselectField,
  selectedFieldClientId,
  selectedGroupColumn = null,
  previewValues,
  onPreviewChange,
  onAddField,
  onUpdateSection,
  onDeleteSection,
  onDeleteField,
  onSelectGroupColumn,
  onDeleteGroupColumn,
  onApplyGroupRowPreset,
}: Props) {
  const { ref, handleRef, isDropTarget, isDragging } = useSortable({
    id: section.clientId,
    index,
    group: SECTION_GROUP,
    type: 'section',
    accept: ['palette', 'template', 'section', 'field'],
    data: { kind: 'section', clientId: section.clientId },
    disabled,
  })

  const fields = flatTree.filter(
    (n) => n.kind === 'field' && n.parentKey === section.clientId,
  )

  return (
    <div
      ref={ref}
      className={`group relative overflow-hidden rounded-xl border bg-surface transition-colors ${
        isSelected
          ? 'border-accent shadow-sm'
          : 'border-line hover:border-accent-border'
      } ${isDropTarget ? 'border-accent bg-accent-light/30' : ''}`}
      style={{ opacity: isDragging ? 0.5 : 1 }}
    >
      <div
        className={`flex items-center justify-between gap-2 border-b border-line px-3 py-2 transition-colors ${
          isSelected
            ? 'bg-accent-light/70'
            : 'bg-surface-warm/80 hover:bg-surface-warm'
        }`}
        onClick={() => onSelect(section.clientId)}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {/* Pisahkan pegangan drag section ke grip agar drag resize/input di dalam isi section tidak direbut. */}
          <span
            ref={handleRef}
            className="inline-flex shrink-0 cursor-grab items-center"
          >
            <GripVertical className="h-4 w-4 text-muted opacity-50 transition-opacity group-hover:opacity-100" />
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-light text-xs font-bold text-accent">
            {index + 1}
          </span>
          <Input
            value={section.nama}
            disabled={disabled}
            onChange={(e) => {
              e.stopPropagation()
              onUpdateSection(section.clientId, { nama: e.target.value })
            }}
            className="min-w-0 flex-1 border-0 bg-transparent text-sm font-semibold text-ink placeholder:text-muted focus:ring-0"
            placeholder="Nama section"
          />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation()
              onAddField(section.clientId)
            }}
          >
            <Plus className="h-3 w-3" /> Field
          </Button>
          {onDeleteSection ? (
            <Button
              size="sm"
              variant="ghost"
              disabled={disabled}
              className="text-danger hover:bg-danger-soft"
              onClick={(e) => {
                e.stopPropagation()
                onDeleteSection(section.clientId)
              }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-2 bg-surface-2/30 p-3">
        {section.deskripsi && (
          <p className="text-xs italic text-muted">{section.deskripsi}</p>
        )}
        {fields.map((f, idx) => {
          const field = fieldsByClientId.get(f.clientId)
          if (!field) return null
          return (
            <FieldNode
              key={f.clientId}
              fieldClientId={f.clientId}
              index={idx}
              disabled={disabled}
              field={field}
              isSelected={selectedFieldClientId === f.clientId}
              selectedGroupColumnKey={
                selectedGroupColumn?.fieldClientId === f.clientId
                  ? selectedGroupColumn.columnKey
                  : null
              }
              fieldsByClientId={fieldsByClientId}
              onSelect={onSelectField}
              onDeselect={onDeselectField}
              onDeleteField={onDeleteField}
              onSelectGroupColumn={onSelectGroupColumn}
              onDeleteGroupColumn={onDeleteGroupColumn}
              onApplyGroupRowPreset={onApplyGroupRowPreset}
              previewValue={previewValues[f.clientId]}
              onPreviewChange={(value) => onPreviewChange(f.clientId, value)}
            />
          )
        })}
        {fields.length === 0 && (
          <div className="rounded-xl border border-dashed border-line bg-surface/70 px-4 py-5 text-center text-xs text-muted">
            Belum ada pertanyaan. Klik Komponen atau tarik field ke section ini.
          </div>
        )}
      </div>
    </div>
  )
}
