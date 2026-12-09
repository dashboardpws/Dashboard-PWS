import type { ReactNode } from 'react'

export interface KopTableProps<T> {
  headers: string[]
  colSpan: number
  emptyMessage: string
  rows: T[]
  renderRow: (row: T, index: number) => ReactNode
}

export function KopTable<T>({
  headers,
  colSpan,
  emptyMessage,
  rows,
  renderRow,
}: KopTableProps<T>) {
  return (
    <div className="kop-tabel mt-4 overflow-auto border-y border-line">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                className="whitespace-nowrap border-b border-line bg-surface px-3 py-2.5 text-left text-xs font-medium text-muted"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={colSpan}
                className="px-3 py-6 text-center text-sm text-muted"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((r, i) => renderRow(r, i))
          )}
        </tbody>
      </table>
    </div>
  )
}
