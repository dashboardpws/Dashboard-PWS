import { describe, expect, it } from 'vitest'
import type { Warning } from '@/lib/dashboard/warning'
import {
  FILTER_SEMUA,
  filterWarnings,
  hitungPerSeverity,
  ringkasanNotifikasi,
  untukLonceng,
} from './ringkasan'
import type { FilterNotifikasi } from './types'

const TANPA: FilterNotifikasi = {
  severity: FILTER_SEMUA,
  type: FILTER_SEMUA,
  region: FILTER_SEMUA,
}

const buat = (over: Partial<Warning> & Pick<Warning, 'id'>): Warning => ({
  type: 'cakupan_wilayah_rendah',
  severity: 'attention',
  title: over.id,
  description: '',
  period: { startDate: '2026-01-01', endDate: '2026-12-31' },
  region: null,
  status: 'active',
  source: 'kelurahan',
  sourceId: null,
  createdAt: '2026-10-01T00:00:00.000Z',
  resolvedAt: null,
  ...over,
})

describe('filterWarnings', () => {
  const list = [
    buat({
      id: 'global',
      severity: 'critical',
      type: 'sasaran_belum_dikunjungi',
      region: null,
    }),
    buat({
      id: 'trajeng',
      severity: 'attention',
      type: 'cakupan_wilayah_rendah',
      region: 'Trajeng',
    }),
    buat({
      id: 'tambaan',
      severity: 'info',
      type: 'jadwal_terlambat',
      region: 'Tambaan',
    }),
    buat({
      id: 'dismissed',
      severity: 'critical',
      region: 'Trajeng',
      status: 'dismissed',
    }),
  ]

  it('memfilter status active, severity, jenis, dan mengurutkan berdasarkan severity', () => {
    expect(filterWarnings(list, TANPA).map((w) => w.id)).toEqual([
      'global',
      'trajeng',
      'tambaan',
    ])
    expect(
      filterWarnings(list, { ...TANPA, severity: 'critical' }).map((w) => w.id),
    ).toEqual(['global'])
    expect(
      filterWarnings(list, { ...TANPA, type: 'jadwal_terlambat' }).map(
        (w) => w.id,
      ),
    ).toEqual(['tambaan'])
    expect(
      filterWarnings(list, {
        severity: 'info',
        type: 'sasaran_belum_dikunjungi',
        region: FILTER_SEMUA,
      }),
    ).toEqual([])
  })

  it('filter wilayah tetap menyertakan warning global tanpa wilayah', () => {
    expect(
      filterWarnings(list, { ...TANPA, region: 'Trajeng' }).map((w) => w.id),
    ).toEqual(['global', 'trajeng'])
    expect(
      filterWarnings(list, { ...TANPA, region: 'Mayangan' }).map((w) => w.id),
    ).toEqual(['global'])
  })
})

describe('hitungPerSeverity, ringkasanNotifikasi, dan untukLonceng', () => {
  const list = [
    buat({ id: 'i1', severity: 'info' }),
    buat({ id: 'c1', severity: 'critical' }),
    buat({ id: 'c2', severity: 'critical' }),
    buat({ id: 'a1', severity: 'attention' }),
    buat({ id: 'd1', severity: 'critical', status: 'dismissed' }),
  ]

  it('menghitung ringkasan hanya dari warning aktif', () => {
    expect(hitungPerSeverity(list)).toEqual({
      critical: 2,
      attention: 1,
      reminder: 0,
      info: 1,
    })
    expect(ringkasanNotifikasi(list)).toMatchObject({
      total: 4,
      kritis: 2,
      teratas: { id: 'c1' },
    })
    expect(ringkasanNotifikasi([]).teratas).toBeNull()
  })

  it('untukLonceng mengurutkan aktif sesuai severity dan menghitung hidden', () => {
    const { rows, hidden } = untukLonceng(list, 2)
    expect(rows.map((w) => w.id)).toEqual(['c1', 'c2'])
    expect(hidden).toBe(2)
    expect(untukLonceng([])).toEqual({ rows: [], hidden: 0 })
  })
})
