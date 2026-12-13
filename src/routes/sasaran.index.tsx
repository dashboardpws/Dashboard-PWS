import { createFileRoute, redirect } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth/auth'

function opsiSearch(search: Record<string, unknown>): {
  q?: string
  status?: string
  kel?: string
  page?: number
} {
  const q =
    typeof search.q === 'string' && search.q.trim() ? search.q : undefined
  const status =
    typeof search.status === 'string' && search.status.trim()
      ? search.status
      : undefined
  const kel =
    typeof search.kel === 'string' && search.kel.trim() ? search.kel : undefined
  const pageNum =
    typeof search.page === 'number'
      ? search.page
      : typeof search.page === 'string'
        ? Number(search.page)
        : NaN
  const page = Number.isInteger(pageNum) && pageNum > 0 ? pageNum : undefined
  return { q, status, kel, page }
}

/**
 * Data Sasaran sekarang berada di dalam halaman Laporan (tab Data Sasaran).
 * Route ini dipertahankan sebagai pengalihan supaya tautan atau bookmark lama
 * tetap mendarat di daftar sasaran dengan filter yang sama.
 */
export const Route = createFileRoute('/sasaran/')({
  validateSearch: (search: Record<string, unknown>) => opsiSearch(search),
  beforeLoad: async ({ search }) => {
    await requireAuth()
    throw redirect({
      to: '/laporan',
      search: {
        section: 'sasaran',
        q: search.q,
        status: search.status,
        kel: search.kel,
        page: search.page,
      },
      replace: true,
    })
  },
})
