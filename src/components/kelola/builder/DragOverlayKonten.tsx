import { ikonUntuk } from './ikon-builder'
import {
  cariTemplate,
  idDragTemplate,
} from '@/lib/service/form-builder/template-field'
import { TIPE_FIELD_LABELS } from './types'
import type { DraftFormDocument } from './types'

export interface DataDrag {
  kind?: 'palette' | 'template' | 'field' | 'section' | 'group-column'
  fieldType?: keyof typeof TIPE_FIELD_LABELS
  templateId?: string
  clientId?: string
  fieldClientId?: string
  columnKey?: string
}

export interface DragOverlayKontenProps {
  /** Tipe ditulis manual karena `@dnd-kit/react` tidak mengekspor ulang `Draggable`. */
  source: { id?: string | number; data?: DataDrag }
  document: DraftFormDocument | null
}

export function DragOverlayKonten({
  source,
  document,
}: DragOverlayKontenProps) {
  const { label, ikon } = ringkas(source.data, document)
  if (!label)
    return (
      <span className="text-xs text-muted">{String(source.id ?? '—')}</span>
    )

  const Icon = ikonUntuk(ikon)

  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-accent-border bg-surface px-2 py-1 shadow-lg">
      <Icon className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={2} />
      <span className="text-xs font-medium text-ink">{label}</span>
    </div>
  )
}

function ringkas(
  data: DataDrag | undefined,
  document: DraftFormDocument | null,
): { label: string | null; ikon: string | undefined } {
  if (!data) return { label: null, ikon: undefined }

  switch (data.kind) {
    case 'palette':
      return {
        label: data.fieldType ? TIPE_FIELD_LABELS[data.fieldType] : null,
        ikon: data.fieldType,
      }

    case 'template': {
      const template = data.templateId
        ? cariTemplate(idDragTemplate(data.templateId))
        : null
      return { label: template?.label ?? null, ikon: template?.ikon }
    }

    case 'field': {
      const field = document?.fields.find((f) => f.clientId === data.clientId)
      if (!field) return { label: null, ikon: undefined }
      return {
        label: field.label.trim() || field.nama.trim() || null,
        ikon: field.tipe,
      }
    }

    case 'group-column': {
      const group = document?.fields.find(
        (f) => f.clientId === data.fieldClientId,
      )
      const col = group?.groupColumns?.find((c) => c.key === data.columnKey)
      if (!col) return { label: null, ikon: undefined }
      return {
        label: col.label.trim() || col.key,
        ikon: col.type,
      }
    }

    case 'section': {
      const section = document?.sections.find(
        (s) => s.clientId === data.clientId,
      )
      return { label: section?.nama.trim() || null, ikon: 'section' }
    }

    default:
      return { label: null, ikon: undefined }
  }
}
