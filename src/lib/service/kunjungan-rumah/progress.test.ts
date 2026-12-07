import { describe, expect, it } from 'vitest'
import { validInput } from './kunjungan-rumah.fixture'
import {
  computeBahaCount,
  computeFillPercent,
  computeStepState,
} from './progress'

function emptyInput() {
  const input = validInput()
  return {
    ...input,
    info: Object.fromEntries(
      Object.keys(input.info).map((k) => [k, '']),
    ) as typeof input.info,
    anggota: [],
    penilaian: [],
    masalah: [],
    hasil: '',
    ttd: '',
    fotos: [],
  }
}

describe('computeFillPercent', () => {
  it('0% saat kosong dan parsial saat sebagian terisi', () => {
    const kosong = emptyInput()
    expect(computeFillPercent(kosong)).toBe(0)

    kosong.info.tglPengumpulan = '2026-02-14'
    const parsial = computeFillPercent(kosong)
    expect(parsial).toBeGreaterThan(0)
    expect(parsial).toBeLessThan(100)
  })

  it('100% saat semua wajib terisi dan dokumentasi dihitung sebagai 1 butir wajib', () => {
    const penuh = validInput()
    expect(computeFillPercent(penuh)).toBe(100)
    expect(computeFillPercent({ ...penuh, fotos: [] })).toBeLessThan(100)
  })
})

describe('computeBahaCount', () => {
  it('hanya menghitung centang tanda bahaya yang ada di definisi sasaran', () => {
    expect(computeBahaCount([])).toBe(0)
    expect(
      computeBahaCount([
        {
          id: 'p1',
          anggotaId: 'a1',
          sasaran: 'ibu-hamil',
          values: {},
          checks: { demam: true, bukuKia: true },
          prioritas: [],
        },
        {
          id: 'p2',
          anggotaId: 'a1',
          sasaran: 'dewasa',
          values: {},
          checks: { demam: true },
          prioritas: [],
        },
      ]),
    ).toBe(1)
  })
})

describe('computeStepState', () => {
  it('mengikuti urutan langkah anggota -> penilaian -> ttd', () => {
    const { anggota, penilaian } = validInput()
    expect(computeStepState({ anggota: [], penilaian: [], ttd: '' })).toEqual([
      'now',
      'todo',
      'todo',
    ])
    expect(computeStepState({ anggota, penilaian: [], ttd: '' })).toEqual([
      'done',
      'now',
      'todo',
    ])
    expect(computeStepState({ anggota, penilaian, ttd: '' })).toEqual([
      'done',
      'done',
      'now',
    ])
    expect(computeStepState({ anggota, penilaian, ttd: 'Siti' })).toEqual([
      'done',
      'done',
      'done',
    ])
  })
})
