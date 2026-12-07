import { describe, expect, it } from 'vitest'
import type { Warning } from '@/lib/dashboard/warning'
import {
  BATAS_RIWAYAT_ID,
  BATAS_TOAST_PER_SESI,
  bacaDitampilkan,
  pilihKandidatToast,
  simpanSession,
  tandaiDitampilkan,
} from './toast-dedup'
import type { SimpanToast } from './toast-dedup'

const buat = (
  over: Partial<Warning> & Pick<Warning, 'id' | 'severity'>,
): Warning => ({
  type: 'cakupan_wilayah_rendah',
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

const simpanPalsu = (): SimpanToast => {
  let isi: string[] = []
  return {
    baca: () => [...isi],
    tulis: (ids) => {
      isi = [...ids]
    },
  }
}

const simpanRusak = (): SimpanToast => ({
  baca: () => {
    throw new Error('storage penuh')
  },
  tulis: () => {
    throw new Error('storage penuh')
  },
})

describe('pilihKandidatToast', () => {
  it('mengurutkan severity dan membuang yang sudah tampil atau bukan active', () => {
    const daftar = [
      buat({ id: 'a', severity: 'info' }),
      buat({ id: 'b', severity: 'reminder' }),
      buat({ id: 'c', severity: 'critical' }),
      buat({ id: 'd', severity: 'attention' }),
      buat({ id: 'x', severity: 'critical', status: 'dismissed' }),
    ]
    expect(pilihKandidatToast(daftar, ['d']).map((w) => w.id)).toEqual([
      'c',
      'b',
      'a',
    ])
  })

  it('memotong kandidat sesuai sisa kuota sesi hingga kosong saat kuota habis', () => {
    const daftar = Array.from({ length: BATAS_TOAST_PER_SESI + 2 }, (_, i) =>
      buat({ id: `w${i}`, severity: 'critical' }),
    )
    expect(pilihKandidatToast(daftar, ['s1', 's2'])).toHaveLength(
      BATAS_TOAST_PER_SESI - 2,
    )

    const penuh = Array.from({ length: BATAS_TOAST_PER_SESI }, (_, i) =>
      String(i),
    )
    expect(pilihKandidatToast(daftar, penuh)).toEqual([])
  })
})

describe('tandaiDitampilkan dan kegagalan storage', () => {
  it('menggabungkan tanpa duplikat dan membuang ID paling lama saat riwayat penuh', () => {
    const simpan = simpanPalsu()
    expect(tandaiDitampilkan(['a', 'b'], simpan)).toEqual(['a', 'b'])
    expect(tandaiDitampilkan(['b', 'c'], simpan)).toEqual(['a', 'b', 'c'])
    expect(bacaDitampilkan(simpan)).toEqual(['a', 'b', 'c'])

    const penuh = simpanPalsu()
    tandaiDitampilkan(
      Array.from({ length: BATAS_RIWAYAT_ID }, (_, i) => `lama-${i}`),
      penuh,
    )
    const hasil = tandaiDitampilkan(['baru-terakhir'], penuh)
    expect(hasil).toHaveLength(BATAS_RIWAYAT_ID)
    expect(hasil.at(-1)).toBe('baru-terakhir')
    expect(hasil).not.toContain('lama-0')
  })

  it('gugur diam saat storage rusak maupun saat SSR tanpa window', () => {
    expect(bacaDitampilkan(simpanRusak())).toEqual([])
    expect(() => tandaiDitampilkan(['a'], simpanRusak())).not.toThrow()
    expect(bacaDitampilkan(simpanSession())).toEqual([])
    expect(() => tandaiDitampilkan(['a'], simpanSession())).not.toThrow()
  })
})
