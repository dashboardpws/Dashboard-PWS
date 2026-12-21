import { useSortable } from '@dnd-kit/react/sortable'
import {
  GripVertical,
  Trash2,
  Settings,
  AlertTriangle,
  EyeOff,
  Database,
} from 'lucide-react'
import type { DraftField } from './types'
import { TIPE_FIELD_LABELS, TIPE_BUTUH_OPSI } from './types'
import { cariSumber } from '@/lib/service/form-builder/sumber-opsi'
import { keCamelCase } from '@/lib/service/form-builder/validasi'
import type { GroupColumnSpan } from '@/lib/form-builder/group-columns'
import { DynamicField } from '@/components/survey/DynamicField'
import { fieldKeRuntime } from '@/components/kelola/builder/preview/draft-ke-runtime'
import { GroupFieldCanvas } from './GroupFieldCanvas'

interface Props {
  fieldClientId: string
  index: number
  disabled?: boolean
  field: DraftField
  isSelected: boolean
  selectedGroupColumnKey?: string | null
  fieldsByClientId?: Map<string, DraftField>
  onSelect: (clientId: string) => void
  onDeselect: () => void
  onDeleteField?: (clientId: string) => void
  onSelectGroupColumn?: (fieldClientId: string, columnKey: string) => void
  onDeleteGroupColumn?: (fieldClientId: string, columnKey: string) => void
  onApplyGroupRowPreset?: (
    fieldClientId: string,
    rowIndex: number,
    spans: readonly GroupColumnSpan[],
  ) => void
  previewValue: unknown
  onPreviewChange: (value: unknown) => void
}

export function FieldNode({
  fieldClientId,
  index,
  disabled,
  field,
  isSelected,
  selectedGroupColumnKey = null,
  fieldsByClientId,
  onSelect,
  onDeselect,
  onDeleteField,
  onSelectGroupColumn,
  onDeleteGroupColumn,
  onApplyGroupRowPreset,
  previewValue,
  onPreviewChange,
}: Props) {
  const { ref, handleRef, isDragging, isDropTarget } = useSortable({
    id: fieldClientId,
    index,
    group: field.sectionClientId,
    type: 'field',
    accept: ['palette', 'template', 'field'],
    data: { kind: 'field', clientId: fieldClientId },
    disabled,
  })

  const needsOptions = TIPE_BUTUH_OPSI.includes(field.tipe)
  const jumlahOpsiAktif = field.opsi.filter(
    (o) => o.aktif && (o.value.trim() || keCamelCase(o.label)),
  ).length
  const hasOptions = jumlahOpsiAktif > 0
  const source = cariSumber(field.optionSourceType, field.optionSourceKey)
  const sumberDipakai = source !== null
  const groupKosong =
    field.tipe === 'group' && (field.groupColumns?.length ?? 0) === 0
  const adaMetadata = source !== null || (hasOptions && !sumberDipakai)
  // Nonaktifkan pencarian warga di canvas agar ketikan tidak memicu request ke server.
  const fieldPreview = { ...fieldKeRuntime(field, index), cariWarga: null }
  const isGroup = field.tipe === 'group'

  return (
    <div
      ref={ref}
      style={{ opacity: isDragging ? 0.4 : 1 }}
      className={`group relative rounded-xl border p-2.5 transition-colors ${
        isSelected || selectedGroupColumnKey
          ? 'border-accent bg-accent-light/60'
          : 'border-line bg-surface hover:border-control'
      } ${isDropTarget && !isDragging && !isGroup ? 'border-accent bg-accent-light/40' : ''}`}
      onClick={() => onSelect(fieldClientId)}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {/* Pada field Group, pegangan drag dipisah ke ikon grip agar drag sub-field di dalamnya tidak bentrok. */}
          <span
            ref={isGroup ? handleRef : undefined}
            className="inline-flex cursor-grab items-center"
          >
            <GripVertical className="h-3.5 w-3.5 shrink-0 text-muted opacity-50 transition-opacity group-hover:opacity-100" />
          </span>
          <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted">
            {TIPE_FIELD_LABELS[field.tipe]}
          </span>
          {((needsOptions && !hasOptions && !sumberDipakai) || groupKosong) && (
            <AlertTriangle className="h-3.5 w-3.5 text-danger">
              <title>
                {groupKosong
                  ? 'Group belum memiliki field'
                  : 'Butuh opsi jawaban'}
              </title>
            </AlertTriangle>
          )}
          {field.wajib && (
            <span className="text-danger" title="Wajib">
              *
            </span>
          )}
          {!field.aktif && (
            <EyeOff className="h-3.5 w-3.5 text-amber-500">
              <title>Nonaktif</title>
            </EyeOff>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Pengaturan pertanyaan"
            title="Pengaturan pertanyaan"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-line bg-surface text-muted transition-colors hover:border-control hover:text-ink"
            onClick={(e) => {
              e.stopPropagation()
              if (isSelected) {
                onDeselect()
              } else {
                onSelect(fieldClientId)
              }
            }}
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
          {onDeleteField ? (
            <button
              type="button"
              aria-label="Hapus pertanyaan"
              title="Hapus pertanyaan"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-line bg-surface text-danger transition-colors hover:border-danger-border hover:bg-danger-soft"
              onClick={(e) => {
                e.stopPropagation()
                onDeleteField(fieldClientId)
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {isGroup ? (
        <GroupFieldCanvas
          field={field}
          disabled={disabled}
          selectedColumnKey={selectedGroupColumnKey}
          fieldsByClientId={fieldsByClientId}
          onSelectGroup={() => onSelect(fieldClientId)}
          onSelectColumn={(columnKey) =>
            onSelectGroupColumn?.(fieldClientId, columnKey)
          }
          onDeleteColumn={(columnKey) =>
            onDeleteGroupColumn?.(fieldClientId, columnKey)
          }
          onApplyRowPreset={(rowIndex, spans) =>
            onApplyGroupRowPreset?.(fieldClientId, rowIndex, spans)
          }
        />
      ) : (
        /* Ringkas tinggi pratinjau di canvas supaya lebih banyak pertanyaan muat tanpa scroll panjang. */
        <div
          className="pointer-events-auto [&_textarea]:min-h-12 [&_textarea]:py-1.5"
          onClick={() => onSelect(fieldClientId)}
        >
          <DynamicField
            field={fieldPreview}
            value={previewValue}
            onChange={onPreviewChange}
          />
        </div>
      )}

      {adaMetadata ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted">
          {source ? (
            <span
              className="inline-flex items-center gap-1"
              title={
                source.perluServer
                  ? 'Dibaca dari database saat form diisi'
                  : 'Daftar tetap dari enum data warga'
              }
            >
              <Database className="h-3 w-3" />
              {source.label}
            </span>
          ) : null}
          {hasOptions && !sumberDipakai ? (
            <span>{jumlahOpsiAktif} opsi</span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
