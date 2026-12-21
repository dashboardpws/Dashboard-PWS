import { useEffect, useRef, useState } from 'react'
import { useDragOperation, useDraggable, useDroppable } from '@dnd-kit/react'
import {
  AlertTriangle,
  Database,
  EyeOff,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  CLASS_COL_SPAN,
  LABEL_SPAN_GROUP,
  MIN_SPAN_KOLOM_GROUP,
  bolehDiDalamGroup,
  hitungSpanGeserBatas,
  opsiKolomTerstruktur,
  susunBarisGroup,
} from '@/lib/form-builder/group-columns'
import type {
  GroupColumnDefinition,
  GroupColumnSpan,
  SnapTargetGroup,
} from '@/lib/form-builder/group-columns'
import { cariTemplate } from '@/lib/service/form-builder/template-field'
import { cariSumber, opsiEnum } from '@/lib/service/form-builder/sumber-opsi'
import { TIPE_BUTUH_OPSI, TIPE_FIELD_LABELS } from './types'
import type { DraftField } from './types'

export interface GroupSnapDropData {
  kind: 'group-snap'
  fieldClientId: string
  snap: SnapTargetGroup
}

function rasioSpans(spans: readonly GroupColumnSpan[]): number[] {
  const fpb = (a: number, b: number): number => (b === 0 ? a : fpb(b, a % b))
  const pembagi = spans.reduce((acc, s) => fpb(acc, s), spans[0] ?? 1)
  return spans.map((s) => s / (pembagi || 1))
}

function labelRasioSpans(spans: readonly GroupColumnSpan[]): string {
  return rasioSpans(spans).join(' / ')
}

/** Posisi tepat tengah celah (gap-3 = 12px) setelah kolom grid ke-k dari 12 kolom. */
function posisiCelahPersen(kolomKumulatif: number): string {
  const persen = (kolomKumulatif / 12) * 100
  const geserPx = ((kolomKumulatif - 6) / 12) * 12
  return `calc(${persen}% + ${geserPx}px)`
}

const ACCEPT_GROUP_SNAP = ['palette', 'template', 'field', 'group-column']

function sumberBolehSnapKeGroup(
  source: ReturnType<typeof useDragOperation>['source'],
  fieldClientId: string,
  fieldsByClientId?: Map<string, DraftField>,
): { aktif: boolean; selfColumnKey: string | null } {
  if (!source) return { aktif: false, selfColumnKey: null }
  const data = source.data as
    | {
        kind?: string
        fieldType?: string
        templateId?: string
        clientId?: string
        fieldClientId?: string
        columnKey?: string
      }
    | undefined
  if (!data?.kind) return { aktif: false, selfColumnKey: null }

  if (data.kind === 'palette') {
    return {
      aktif: Boolean(data.fieldType && bolehDiDalamGroup(data.fieldType)),
      selfColumnKey: null,
    }
  }
  if (data.kind === 'template') {
    const tpl = cariTemplate(String(source.id))
    return {
      aktif: Boolean(tpl && bolehDiDalamGroup(tpl.tipe)),
      selfColumnKey: null,
    }
  }
  if (data.kind === 'field') {
    if (data.clientId === fieldClientId) {
      return { aktif: false, selfColumnKey: null }
    }
    const dragged = data.clientId
      ? fieldsByClientId?.get(data.clientId)
      : undefined
    return {
      aktif: Boolean(dragged && bolehDiDalamGroup(dragged.tipe)),
      selfColumnKey: null,
    }
  }
  if (data.kind === 'group-column') {
    return {
      aktif: true,
      selfColumnKey:
        data.fieldClientId === fieldClientId ? (data.columnKey ?? null) : null,
    }
  }
  return { aktif: false, selfColumnKey: null }
}

interface Props {
  field: DraftField
  disabled?: boolean
  selectedColumnKey: string | null
  fieldsByClientId?: Map<string, DraftField>
  onSelectGroup: () => void
  onSelectColumn: (columnKey: string) => void
  onDeleteColumn: (columnKey: string) => void
  onApplyRowPreset: (
    rowIndex: number,
    spans: readonly GroupColumnSpan[],
  ) => void
}

export function GroupFieldCanvas({
  field,
  disabled,
  selectedColumnKey,
  fieldsByClientId,
  onSelectGroup,
  onSelectColumn,
  onDeleteColumn,
  onApplyRowPreset,
}: Props) {
  const { source } = useDragOperation()
  const { aktif: sedangDragCocok, selfColumnKey } = sumberBolehSnapKeGroup(
    source,
    field.clientId,
    fieldsByClientId,
  )

  const columns = field.groupColumns ?? []
  const rows = susunBarisGroup(columns)

  return (
    <div className="grid gap-1.5" onClick={onSelectGroup}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-ink">
          {field.label.trim() || field.nama.trim() || '(tanpa label)'}
          {field.wajib ? <span className="text-danger"> *</span> : null}
        </span>
        {columns.length > 0 ? (
          <span className="text-[11px] text-muted">
            {columns.length} field · {rows.length} baris
          </span>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <EmptyGroupDropZone
          fieldClientId={field.clientId}
          disabled={disabled || !sedangDragCocok}
          dragAktif={sedangDragCocok}
        />
      ) : (
        <div className="grid gap-1 rounded-lg border border-line-2 bg-surface-2/45 p-2">
          <RowSnapBar
            id={`group-snap:${field.clientId}:atas:0`}
            fieldClientId={field.clientId}
            snap={{ posisi: 'atas', rowIndex: 0 }}
            disabled={disabled || !sedangDragCocok}
            dragAktif={sedangDragCocok}
          />

          {rows.map((baris, rowIndex) => (
            <GroupRow
              key={`${rowIndex}-${baris.map((c) => c.key).join('-')}`}
              fieldClientId={field.clientId}
              baris={baris}
              rowIndex={rowIndex}
              disabled={disabled}
              dragAktif={sedangDragCocok}
              selfColumnKey={selfColumnKey}
              selectedColumnKey={selectedColumnKey}
              onSelectColumn={onSelectColumn}
              onDeleteColumn={onDeleteColumn}
              onApplyRowPreset={onApplyRowPreset}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function EmptyGroupDropZone({
  fieldClientId,
  disabled,
  dragAktif,
}: {
  fieldClientId: string
  disabled?: boolean
  dragAktif: boolean
}) {
  const { ref, isDropTarget } = useDroppable({
    id: `group-snap:${fieldClientId}:kosong`,
    accept: ACCEPT_GROUP_SNAP,
    collisionPriority: 5,
    disabled,
    data: {
      kind: 'group-snap',
      fieldClientId,
      snap: { posisi: 'kosong' },
    } satisfies GroupSnapDropData,
  })

  return (
    <div
      ref={ref}
      className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-4 text-center transition-[border-color,background-color] duration-180 ${
        isDropTarget
          ? 'border-accent bg-accent-light/85 text-accent-ink'
          : dragAktif
            ? 'border-accent-border bg-accent-light/35 text-ink'
            : 'border-line bg-surface-2/40 text-muted'
      }`}
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold">
        <Plus className="h-3.5 w-3.5 text-accent" />
        <span>
          {isDropTarget
            ? 'Lepas di sini untuk menambahkan field'
            : 'Tarik komponen atau template ke sini'}
        </span>
      </div>
      <p className="text-[11px] text-muted">
        Lepas di sisi kiri, kanan, atas, atau bawah untuk mengatur tata letak.
      </p>
    </div>
  )
}

function RowSnapBar({
  id,
  fieldClientId,
  snap,
  disabled,
  dragAktif,
}: {
  id: string
  fieldClientId: string
  snap: SnapTargetGroup
  disabled?: boolean
  dragAktif: boolean
}) {
  const { ref, isDropTarget } = useDroppable({
    id,
    accept: ACCEPT_GROUP_SNAP,
    collisionPriority: 5,
    disabled,
    data: {
      kind: 'group-snap',
      fieldClientId,
      snap,
    } satisfies GroupSnapDropData,
  })

  return (
    <div
      ref={ref}
      className={`flex items-center justify-center rounded-md transition-[height,background-color,border-color] duration-180 ${
        isDropTarget
          ? 'h-9 border-2 border-dashed border-accent bg-accent-light/85 text-[11px] font-semibold text-accent-ink'
          : dragAktif
            ? 'h-3 border border-dashed border-accent-border/70 bg-accent-light/30'
            : 'h-1'
      }`}
    >
      {isDropTarget ? 'Snap baris baru (Penuh)' : null}
    </div>
  )
}

function GroupRow({
  fieldClientId,
  baris,
  rowIndex,
  disabled,
  dragAktif,
  selfColumnKey,
  selectedColumnKey,
  onSelectColumn,
  onDeleteColumn,
  onApplyRowPreset,
}: {
  fieldClientId: string
  baris: GroupColumnDefinition[]
  rowIndex: number
  disabled?: boolean
  dragAktif: boolean
  selfColumnKey: string | null
  selectedColumnKey: string | null
  onSelectColumn: (columnKey: string) => void
  onDeleteColumn: (columnKey: string) => void
  onApplyRowPreset: (
    rowIndex: number,
    spans: readonly GroupColumnSpan[],
  ) => void
}) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [resizeAktif, setResizeAktif] = useState<{
    edgeIndex: number
    spans: readonly GroupColumnSpan[]
  } | null>(null)
  const bisaResizeBaris = !disabled && baris.length >= 2
  const spansDasar: readonly GroupColumnSpan[] = baris.map((c) => c.span ?? 12)
  const spansTampil: readonly GroupColumnSpan[] =
    resizeAktif?.spans ?? spansDasar
  const rasioTampil = rasioSpans(spansTampil)

  return (
    <div className="grid gap-1">
      <div className="group/row relative">
        <div
          ref={rowRef}
          className="grid grid-cols-12 gap-3 max-sm:grid-cols-1"
        >
          {baris.map((col, idx) => (
            <GroupColumnTile
              key={col.key}
              fieldClientId={fieldClientId}
              column={col}
              spanTampil={spansTampil[idx] ?? col.span ?? 12}
              disabled={disabled}
              dragAktif={dragAktif}
              isSelfDragged={selfColumnKey === col.key}
              isSelected={selectedColumnKey === col.key}
              onSelect={() => onSelectColumn(col.key)}
              onDelete={() => onDeleteColumn(col.key)}
            />
          ))}
        </div>

        {/* Overlay pembagian grid baris — hanya tampil saat pengguna menahan slider resize. */}
        {resizeAktif ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 grid grid-cols-12 gap-3 rounded-lg max-sm:hidden"
          >
            {spansTampil.map((s, idx) => {
              const sedangDiubah =
                idx === resizeAktif.edgeIndex ||
                idx === resizeAktif.edgeIndex + 1
              return (
                <div
                  key={baris[idx]?.key ?? idx}
                  className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed backdrop-blur-[1px] transition-[grid-column,opacity] duration-140 ${CLASS_COL_SPAN[s]} ${
                    sedangDiubah
                      ? 'border-accent bg-accent-light/75'
                      : 'border-line bg-surface/55 opacity-75'
                  }`}
                >
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-bold shadow-xs ${
                      sedangDiubah
                        ? 'bg-accent text-on-accent'
                        : 'bg-surface-2 text-muted'
                    }`}
                  >
                    {rasioTampil[idx]}
                  </span>
                  <span
                    className={`mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      sedangDiubah
                        ? 'bg-surface/90 text-accent-ink'
                        : 'bg-surface/80 text-muted'
                    }`}
                  >
                    {LABEL_SPAN_GROUP[s]}
                  </span>
                </div>
              )
            })}
            <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 rounded-full border border-accent bg-surface px-2.5 py-0.5 text-[11px] font-bold text-accent-ink shadow-sm">
              {labelRasioSpans(spansTampil)}
            </div>
          </div>
        ) : null}

        {/* Slider pemisah tepat di celah antara dua field; hanya mengubah dua field yang diapitnya. */}
        {bisaResizeBaris
          ? spansTampil.slice(0, -1).map((_, edgeIdx) => {
              const isEdgeResizing = resizeAktif?.edgeIndex === edgeIdx
              const totalPasangan =
                spansDasar[edgeIdx]! + spansDasar[edgeIdx + 1]!
              if (
                !isEdgeResizing &&
                totalPasangan <= MIN_SPAN_KOLOM_GROUP * 2
              ) {
                return null
              }
              const kolomKumulatif = spansTampil
                .slice(0, edgeIdx + 1)
                .reduce((acc, s) => acc + s, 0)
              return (
                <RowResizeHandle
                  key={`edge-${edgeIdx}`}
                  edgeIndex={edgeIdx}
                  spansSaatIni={spansDasar}
                  kolomKumulatif={kolomKumulatif}
                  rowRef={rowRef}
                  isResizing={isEdgeResizing}
                  onResizeStart={(spans) =>
                    setResizeAktif({ edgeIndex: edgeIdx, spans })
                  }
                  onResizePreview={(spans) =>
                    setResizeAktif({ edgeIndex: edgeIdx, spans })
                  }
                  onResizeCommit={(spans) => {
                    setResizeAktif(null)
                    onApplyRowPreset(rowIndex, spans)
                  }}
                  onResizeCancel={() => setResizeAktif(null)}
                />
              )
            })
          : null}
      </div>

      <RowSnapBar
        id={`group-snap:${fieldClientId}:bawah:${rowIndex}`}
        fieldClientId={fieldClientId}
        snap={{ posisi: 'bawah', rowIndex }}
        disabled={disabled || !dragAktif}
        dragAktif={dragAktif}
      />
    </div>
  )
}

function RowResizeHandle({
  edgeIndex,
  spansSaatIni,
  kolomKumulatif,
  rowRef,
  isResizing,
  onResizeStart,
  onResizePreview,
  onResizeCommit,
  onResizeCancel,
}: {
  edgeIndex: number
  spansSaatIni: readonly GroupColumnSpan[]
  kolomKumulatif: number
  rowRef: React.RefObject<HTMLDivElement | null>
  isResizing: boolean
  onResizeStart: (spans: readonly GroupColumnSpan[]) => void
  onResizePreview: (spans: readonly GroupColumnSpan[]) => void
  onResizeCommit: (spans: readonly GroupColumnSpan[]) => void
  onResizeCancel: () => void
}) {
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      cleanupRef.current?.()
    }
  }, [])

  const handleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()

    // Kunci snapshot span awal saat pointer ditekan agar hanya pasangan kiri-kanan ini yang berubah tanpa loncatan awal.
    const spansAwal = [...spansSaatIni]
    let spansTerakhir: readonly GroupColumnSpan[] = spansAwal

    const hitungDariClientX = (
      clientX: number,
    ): readonly GroupColumnSpan[] | null => {
      const rowRect = rowRef.current?.getBoundingClientRect()
      if (!rowRect || rowRect.width <= 0) return null
      // Invers persis dari posisiCelahPersen(k) untuk gap-3 (12px).
      const posisiKolom =
        ((clientX - rowRect.left + 6) / (rowRect.width + 12)) * 12
      return hitungSpanGeserBatas(spansAwal, edgeIndex, posisiKolom)
    }

    const prevCursor = document.body.style.cursor
    const prevUserSelect = document.body.style.userSelect
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    const lepas = () => {
      window.removeEventListener('pointermove', onWindowMove)
      window.removeEventListener('pointerup', onWindowUp)
      window.removeEventListener('pointercancel', onWindowCancel)
      window.removeEventListener('blur', onWindowCancel)
      document.body.style.cursor = prevCursor
      document.body.style.userSelect = prevUserSelect
      cleanupRef.current = null
    }

    const onWindowMove = (ev: PointerEvent) => {
      if ((ev.buttons & 1) === 0) {
        lepas()
        onResizeCommit(spansTerakhir)
        return
      }
      const kandidat = hitungDariClientX(ev.clientX)
      if (!kandidat) return
      spansTerakhir = kandidat
      onResizePreview(kandidat)
    }

    const onWindowUp = () => {
      lepas()
      onResizeCommit(spansTerakhir)
    }

    const onWindowCancel = () => {
      lepas()
      onResizeCancel()
    }

    cleanupRef.current?.()
    cleanupRef.current = lepas

    window.addEventListener('pointermove', onWindowMove)
    window.addEventListener('pointerup', onWindowUp)
    window.addEventListener('pointercancel', onWindowCancel)
    window.addEventListener('blur', onWindowCancel)

    onResizeStart(spansAwal)
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Tahan dan geser untuk mengubah perbandingan kolom"
      title="Tahan & geser untuk ubah lebar"
      style={{ left: posisiCelahPersen(kolomKumulatif) }}
      onPointerDown={handleDown}
      onDragStart={(e) => e.preventDefault()}
      onClick={(e) => e.stopPropagation()}
      className={`group/handle absolute inset-y-0 z-40 flex w-6 -translate-x-1/2 touch-none select-none cursor-col-resize items-center justify-center transition-opacity duration-140 max-sm:hidden ${
        isResizing
          ? 'opacity-100'
          : 'opacity-45 hover:opacity-100 group-hover/row:opacity-100'
      }`}
    >
      <span
        className={`pointer-events-none rounded-full transition-[height,width,background-color] duration-140 ${
          isResizing
            ? 'h-full w-1.5 bg-accent shadow-sm'
            : 'h-8 w-1 bg-control group-hover/handle:h-10 group-hover/handle:w-1.5 group-hover/handle:bg-accent'
        }`}
      />
    </div>
  )
}

function GroupColumnTile({
  fieldClientId,
  column,
  spanTampil,
  disabled,
  dragAktif,
  isSelfDragged,
  isSelected,
  onSelect,
  onDelete,
}: {
  fieldClientId: string
  column: GroupColumnDefinition
  spanTampil: GroupColumnSpan
  disabled?: boolean
  dragAktif: boolean
  isSelfDragged: boolean
  isSelected: boolean
  onSelect: () => void
  onDelete: () => void
}) {
  const span: GroupColumnSpan = spanTampil

  const {
    ref: dragRef,
    handleRef,
    isDragging,
  } = useDraggable({
    id: `group-col:${fieldClientId}:${column.key}`,
    type: 'group-column',
    data: {
      kind: 'group-column',
      fieldClientId,
      columnKey: column.key,
    },
    disabled,
  })

  const snapDisabled = disabled || !dragAktif || isSelfDragged
  const leftDrop = useDroppable({
    id: `group-snap:${fieldClientId}:kiri:${column.key}`,
    accept: ACCEPT_GROUP_SNAP,
    collisionPriority: 5,
    disabled: snapDisabled,
    data: {
      kind: 'group-snap',
      fieldClientId,
      snap: { posisi: 'kiri', targetKey: column.key },
    } satisfies GroupSnapDropData,
  })
  const rightDrop = useDroppable({
    id: `group-snap:${fieldClientId}:kanan:${column.key}`,
    accept: ACCEPT_GROUP_SNAP,
    collisionPriority: 5,
    disabled: snapDisabled,
    data: {
      kind: 'group-snap',
      fieldClientId,
      snap: { posisi: 'kanan', targetKey: column.key },
    } satisfies GroupSnapDropData,
  })

  return (
    <div
      ref={dragRef}
      style={{ opacity: isDragging ? 0.35 : 1 }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
      className={`group/tile relative min-w-0 rounded-lg border bg-surface p-2 transition-[border-color,background-color] duration-140 ${CLASS_COL_SPAN[span]} ${
        isSelected
          ? 'border-accent ring-1 ring-accent-border'
          : 'border-line hover:border-control'
      }`}
    >
      {/* Zona snap kiri & kanan bergaya Windows Snap — aktif saat menarik komponen/field. */}
      <div
        ref={leftDrop.ref}
        className={`pointer-events-none absolute inset-y-0 left-0 z-10 flex w-1/2 items-center justify-center rounded-l-lg transition-opacity duration-140 ${
          leftDrop.isDropTarget
            ? 'border-2 border-dashed border-accent bg-accent-light/85 opacity-100'
            : 'opacity-0'
        }`}
      >
        {leftDrop.isDropTarget ? (
          <span className="rounded bg-surface/90 px-1.5 py-0.5 text-[10px] font-semibold text-accent-ink shadow-xs">
            Snap kiri
          </span>
        ) : null}
      </div>
      <div
        ref={rightDrop.ref}
        className={`pointer-events-none absolute inset-y-0 right-0 z-10 flex w-1/2 items-center justify-center rounded-r-lg transition-opacity duration-140 ${
          rightDrop.isDropTarget
            ? 'border-2 border-dashed border-accent bg-accent-light/85 opacity-100'
            : 'opacity-0'
        }`}
      >
        {rightDrop.isDropTarget ? (
          <span className="rounded bg-surface/90 px-1.5 py-0.5 text-[10px] font-semibold text-accent-ink shadow-xs">
            Snap kanan
          </span>
        ) : null}
      </div>

      <div className="mb-1.5 flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            ref={handleRef}
            disabled={disabled}
            aria-label={`Pindahkan ${column.label}`}
            className="inline-flex h-5 w-5 shrink-0 cursor-grab items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-ink disabled:cursor-not-allowed"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          <span className="truncate rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted">
            {TIPE_FIELD_LABELS[column.type]}
          </span>
          <span className="shrink-0 text-[10px] text-muted">
            {LABEL_SPAN_GROUP[span]}
          </span>
          {column.required ? (
            <span className="shrink-0 text-xs text-danger" title="Wajib">
              *
            </span>
          ) : null}
          {column.active === false ? (
            <EyeOff className="h-3 w-3 shrink-0 text-amber-500">
              <title>Nonaktif</title>
            </EyeOff>
          ) : null}
          {TIPE_BUTUH_OPSI.includes(column.type) &&
          !column.optionSourceType &&
          opsiKolomTerstruktur(column).filter(
            (o) => o.aktif !== false && (o.label.trim() || o.value.trim()),
          ).length === 0 ? (
            <AlertTriangle className="h-3 w-3 shrink-0 text-danger">
              <title>Butuh opsi jawaban</title>
            </AlertTriangle>
          ) : null}
        </div>

        {!disabled ? (
          <button
            type="button"
            aria-label={`Hapus ${column.label}`}
            title="Hapus field dari group"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-danger opacity-70 transition-opacity hover:bg-danger-soft hover:opacity-100"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        ) : null}
      </div>

      <MiniPratinjauKolom column={column} />
    </div>
  )
}

function MiniPratinjauKolom({ column }: { column: GroupColumnDefinition }) {
  const source = cariSumber(
    column.optionSourceType ?? null,
    column.optionSourceKey ?? null,
  )
  const opsiLabel = (() => {
    if (source && !source.perluServer) {
      return (opsiEnum(source.key) ?? []).map((o) => o.label)
    }
    const terstruktur = opsiKolomTerstruktur(column)
      .filter((o) => o.aktif !== false)
      .map((o) => o.label.trim() || o.value.trim())
      .filter(Boolean)
    return terstruktur
  })()

  return (
    <div className="grid gap-1">
      <div className="truncate text-xs font-medium text-ink">
        {column.label || '(tanpa label)'}
      </div>
      {column.type === 'checkbox' ? (
        opsiLabel.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {opsiLabel.slice(0, 3).map((opt) => (
              <span
                key={opt}
                className="inline-flex items-center gap-1 rounded border border-line bg-surface-2/60 px-1.5 py-0.5 text-[10px] text-ink-2"
              >
                <span className="h-2.5 w-2.5 rounded-xs border border-control bg-surface" />
                <span className="max-w-20 truncate">{opt}</span>
              </span>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[11px] text-muted">
            <span className="h-3.5 w-3.5 rounded border border-control bg-surface" />
            <span>{source ? source.label : 'Ya / Tidak'}</span>
          </div>
        )
      ) : column.type === 'radio' ? (
        <div className="flex flex-wrap gap-1">
          {(opsiLabel.length > 0 ? opsiLabel : ['Opsi 1', 'Opsi 2'])
            .slice(0, 3)
            .map((opt) => (
              <span
                key={opt}
                className="inline-flex items-center gap-1 rounded border border-line bg-surface-2/60 px-1.5 py-0.5 text-[10px] text-ink-2"
              >
                <span className="h-2.5 w-2.5 rounded-full border border-control" />
                <span className="max-w-20 truncate">{opt}</span>
              </span>
            ))}
        </div>
      ) : column.type === 'select' ? (
        <div className="flex h-7 items-center justify-between rounded border border-control bg-surface-2/40 px-2 text-[11px] text-muted">
          <span className="truncate">
            {opsiLabel[0]
              ? `${opsiLabel[0]}…`
              : source
                ? source.label
                : 'Pilih…'}
          </span>
          <span className="text-[9px]">▾</span>
        </div>
      ) : column.type === 'textarea' ? (
        <div className="h-10 rounded border border-control bg-surface-2/40 px-2 py-1 text-[11px] text-muted">
          {column.placeholder || 'Teks panjang…'}
        </div>
      ) : (
        <div className="flex h-7 items-center rounded border border-control bg-surface-2/40 px-2 text-[11px] text-muted">
          <span className="truncate">
            {column.placeholder ||
              (column.type === 'number'
                ? '0'
                : column.type === 'date'
                  ? 'hh/bb/tttt'
                  : column.type === 'time'
                    ? '--:--'
                    : 'Ketik jawaban…')}
          </span>
        </div>
      )}
      {source ? (
        <div className="flex items-center gap-1 text-[10px] text-muted">
          <Database className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{source.label}</span>
        </div>
      ) : null}
    </div>
  )
}
