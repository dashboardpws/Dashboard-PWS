import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { HTMLAttributes, ReactNode, TdHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { Pagination } from '@/components/ui/Pagination'

export function Td({
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn('px-3.5 py-3.5 align-middle', className)} {...props} />
  )
}

export function Tr({
  hover = true,
  className,
  ...props
}: HTMLAttributes<HTMLTableRowElement> & { hover?: boolean }) {
  return (
    <tr
      className={cn(
        'border-b border-line-2 last:border-none',
        hover && 'transition-colors duration-180 hover:bg-surface-warm',
        className,
      )}
      {...props}
    />
  )
}

export function MobileRow({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'border-b border-line-2 px-4 py-3.5 last:border-none',
        className,
      )}
      {...props}
    />
  )
}

export interface DataTableColumn {
  key: string
  label?: ReactNode
  sortable?: boolean
  align?: 'left' | 'right'
  className?: string
  headerClassName?: string
}

export interface DataTableProps<T> {
  columns: DataTableColumn[]
  rows: T[]
  renderRow: (row: T, index: number) => ReactNode
  renderMobileRow?: (row: T, index: number) => ReactNode
  sortKey?: string | null
  sortDir?: 'asc' | 'desc'
  onSort?: (key: string) => void
  toolbar?: ReactNode
  info?: ReactNode
  emptyMessage?: ReactNode
  page?: number
  canPrev?: boolean
  canNext?: boolean
  onPrev?: () => void
  onNext?: () => void
  /** Hapus bingkai luar ketika DataTable duduk langsung di dalam SectionCard. */
  flat?: boolean
  className?: string
}

interface SortThProps {
  col: DataTableColumn
  active: boolean
  sortDir: 'asc' | 'desc'
  onSort?: (key: string) => void
}

function SortTh({ col, active, sortDir, onSort }: SortThProps) {
  const sortable = col.sortable && onSort
  const handleSort = () => {
    if (sortable) onSort(col.key)
  }
  return (
    <th
      key={col.key}
      onClick={sortable ? handleSort : undefined}
      onKeyDown={
        sortable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleSort()
              }
            }
          : undefined
      }
      tabIndex={sortable ? 0 : undefined}
      role={sortable ? 'button' : undefined}
      aria-sort={
        sortable
          ? active
            ? sortDir === 'asc'
              ? 'ascending'
              : 'descending'
            : 'none'
          : undefined
      }
      className={cn(
        'whitespace-nowrap border-b border-line bg-surface px-3.5 py-3 text-xs font-medium text-muted',
        col.align === 'right' ? 'text-right' : 'text-left',
        sortable &&
          'cursor-pointer select-none hover:text-ink-strong focus-visible:outline-2 focus-visible:outline-accent',
        col.headerClassName,
      )}
    >
      <span
        className={cn(
          'inline-flex items-center gap-1',
          col.align === 'right' && 'justify-end',
          active && 'font-semibold text-ink-strong',
        )}
      >
        {col.label}
        {sortable ? (
          active ? (
            sortDir === 'asc' ? (
              <ArrowUp size={13} aria-hidden="true" />
            ) : (
              <ArrowDown size={13} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown size={13} className="opacity-55" aria-hidden="true" />
          )
        ) : null}
      </span>
    </th>
  )
}

function TempatKosong({
  columns,
  children,
}: {
  columns: number
  children: ReactNode
}) {
  return (
    <td colSpan={columns} className="px-4 py-8 text-center text-sm text-muted">
      {children}
    </td>
  )
}

export function DataTable<T>({
  columns,
  rows,
  renderRow,
  renderMobileRow,
  sortKey,
  sortDir = 'asc',
  onSort,
  toolbar,
  info,
  emptyMessage,
  page,
  canPrev,
  canNext,
  onPrev,
  onNext,
  flat = false,
  className,
}: DataTableProps<T>) {
  const hasPagination = page !== undefined || onPrev || onNext
  return (
    <div
      className={cn(
        'overflow-hidden bg-surface',
        !flat && 'mt-4 rounded-[8px] border border-line',
        className,
      )}
    >
      {toolbar ? (
        <div className="border-b border-line-2 px-4 py-3">{toolbar}</div>
      ) : null}
      {renderMobileRow ? (
        <>
          <div className="overflow-auto">
            <table className="w-full border-collapse text-sm max-md:hidden">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <SortTh
                      key={col.key}
                      col={col}
                      active={sortKey === col.key}
                      sortDir={sortDir}
                      onSort={onSort}
                    />
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length > 0 ? (
                  rows.map((row, i) => renderRow(row, i))
                ) : (
                  <tr>
                    <TempatKosong columns={columns.length}>
                      {emptyMessage ?? 'Belum ada data.'}
                    </TempatKosong>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="md:hidden">
            {rows.length > 0 ? (
              rows.map((row, i) => renderMobileRow(row, i))
            ) : (
              <div className="px-4 py-8 text-center text-sm text-muted">
                {emptyMessage ?? 'Belum ada data.'}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="overflow-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                {columns.map((col) => (
                  <SortTh
                    key={col.key}
                    col={col}
                    active={sortKey === col.key}
                    sortDir={sortDir}
                    onSort={onSort}
                  />
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((row, i) => renderRow(row, i))
              ) : (
                <tr>
                  <TempatKosong columns={columns.length}>
                    {emptyMessage ?? 'Belum ada data.'}
                  </TempatKosong>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {hasPagination ? (
        <Pagination
          info={info}
          canPrev={canPrev}
          canNext={canNext}
          onPrev={onPrev}
          onNext={onNext}
        />
      ) : null}
    </div>
  )
}
