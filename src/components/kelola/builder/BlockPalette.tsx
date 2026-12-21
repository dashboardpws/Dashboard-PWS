import { useCallback, useState } from 'react'
import { useDraggable } from '@dnd-kit/react'
import { ikonUntuk } from './ikon-builder'
import { PaletteHoverPreview } from './PaletteHoverPreview'
import type { HoverPreviewTarget } from './PaletteHoverPreview'
import type { PaletteItem } from './types'
import {
  idDragTemplate,
  templatePerKelompok,
} from '@/lib/service/form-builder/template-field'
import type { TemplateField } from '@/lib/service/form-builder/template-field'

export function BlockPalette({
  items,
  onDragStart,
  disabled,
  onAddField,
  onAddTemplate,
}: {
  items: PaletteItem[]
  onDragStart?: () => void
  disabled?: boolean
  onAddField: (item: PaletteItem) => void
  onAddTemplate: (template: TemplateField) => void
}) {
  const kelompokTemplate = templatePerKelompok()
  const [hoverTarget, setHoverTarget] = useState<HoverPreviewTarget | null>(
    null,
  )

  const tutupHover = useCallback(() => setHoverTarget(null), [])

  return (
    <div
      onScroll={tutupHover}
      onMouseLeave={tutupHover}
      className="h-full min-h-0 w-60 shrink-0 overflow-y-auto overflow-x-hidden border-r border-line bg-surface-2 p-3 max-md:w-full max-md:border-r-0"
    >
      <h3 className="mb-2 text-sm font-semibold text-ink-strong">Komponen</h3>
      <p className="mb-3 text-xs leading-relaxed text-muted">
        Klik atau tarik ke bagian formulir.
      </p>
      <div className="grid gap-2">
        {items.map((item) => (
          <PaletteItemDraggable
            key={item.tipe}
            item={item}
            onDragStart={() => {
              tutupHover()
              onDragStart?.()
            }}
            disabled={disabled}
            onAdd={() => {
              tutupHover()
              onAddField(item)
            }}
            onHover={(rect) => setHoverTarget({ kind: 'palette', item, rect })}
            onLeave={tutupHover}
          />
        ))}
      </div>

      {kelompokTemplate.length > 0 && (
        <>
          <h3 className="mb-1 mt-5 text-sm font-semibold text-ink-strong">
            Template
          </h3>
          {kelompokTemplate.map((group) => (
            <div key={group.kelompok} className="mb-3 last:mb-0">
              <div className="mb-1.5 text-xs font-medium text-muted">
                {group.kelompok}
              </div>
              <div className="grid gap-1.5">
                {group.daftar.map((template) => (
                  <TemplateDraggable
                    key={template.id}
                    template={template}
                    onDragStart={() => {
                      tutupHover()
                      onDragStart?.()
                    }}
                    disabled={disabled}
                    onAdd={() => {
                      tutupHover()
                      onAddTemplate(template)
                    }}
                    onHover={(rect) =>
                      setHoverTarget({ kind: 'template', template, rect })
                    }
                    onLeave={tutupHover}
                  />
                ))}
              </div>
            </div>
          ))}
        </>
      )}

      <PaletteHoverPreview target={hoverTarget} />
    </div>
  )
}

function PaletteItemDraggable({
  item,
  onDragStart,
  disabled,
  onAdd,
  onHover,
  onLeave,
}: {
  item: PaletteItem
  onDragStart?: () => void
  disabled?: boolean
  onAdd: () => void
  onHover: (rect: DOMRect) => void
  onLeave: () => void
}) {
  const Icon = ikonUntuk(item.icon)
  const { ref, isDragging } = useDraggable({
    id: `palette-${item.tipe}`,
    type: 'palette',
    data: { kind: 'palette', fieldType: item.tipe },
    disabled,
  })

  return (
    <button
      type="button"
      ref={ref}
      onDragStart={onDragStart}
      onPointerDown={onLeave}
      onMouseEnter={(e) => onHover(e.currentTarget.getBoundingClientRect())}
      onMouseLeave={onLeave}
      onFocus={(e) => onHover(e.currentTarget.getBoundingClientRect())}
      onBlur={onLeave}
      onClick={onAdd}
      disabled={disabled}
      className="group flex w-full cursor-grab items-center gap-2 rounded-lg border border-line bg-surface p-2.5 text-left transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
      style={{ opacity: isDragging ? 0.5 : 1 }}
    >
      <div className="w-8 h-8 flex items-center justify-center rounded border border-line bg-accent-light">
        <Icon className="w-4 h-4 text-accent" strokeWidth={2} />
      </div>
      <span className="flex-1 text-sm font-medium text-ink truncate">
        {item.label}
      </span>
    </button>
  )
}

function TemplateDraggable({
  template,
  onDragStart,
  disabled,
  onAdd,
  onHover,
  onLeave,
}: {
  template: TemplateField
  onDragStart?: () => void
  disabled?: boolean
  onAdd: () => void
  onHover: (rect: DOMRect) => void
  onLeave: () => void
}) {
  const Icon = ikonUntuk(template.ikon)
  const { ref, isDragging } = useDraggable({
    id: idDragTemplate(template.id),
    type: 'template',
    data: { kind: 'template', templateId: template.id },
    disabled,
  })

  return (
    <button
      type="button"
      ref={ref}
      onDragStart={onDragStart}
      onPointerDown={onLeave}
      onMouseEnter={(e) => onHover(e.currentTarget.getBoundingClientRect())}
      onMouseLeave={onLeave}
      onFocus={(e) => onHover(e.currentTarget.getBoundingClientRect())}
      onBlur={onLeave}
      onClick={onAdd}
      disabled={disabled}
      className="group flex w-full cursor-grab items-center gap-2 rounded-lg border border-dashed border-accent-border bg-accent-light/40 p-2 text-left transition-colors hover:border-accent hover:bg-accent-light disabled:cursor-not-allowed disabled:opacity-50"
      style={{ opacity: isDragging ? 0.5 : 1 }}
    >
      <div className="w-7 h-7 flex items-center justify-center rounded border border-line bg-surface shrink-0">
        <Icon className="w-3.5 h-3.5 text-accent" strokeWidth={2} />
      </div>
      <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink">
        {template.label}
      </span>
    </button>
  )
}
