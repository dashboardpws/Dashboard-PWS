import { describe, expect, it } from 'vitest'
import { sasaranDariTglLahir, umurTahun } from './sasaran-dari-umur'

const ACUAN = '2026-10-09'

describe('umurTahun', () => {
  it('memperhitungkan ulang tahun yang belum terlampaui dan tahun kabisat', () => {
    expect(umurTahun('2010-10-10', ACUAN)).toBe(15)
    expect(umurTahun('2010-10-08', ACUAN)).toBe(16)
    expect(umurTahun('2000-02-29', '2024-02-29')).toBe(24)
    expect(umurTahun('2024-02-29', '2025-02-28')).toBe(0)
  })

  it('mengembalikan null untuk tanggal tidak valid atau di masa depan', () => {
    for (const tidakSah of [
      '',
      'bukan-tanggal',
      '2000-02-30',
      '2001-02-29',
      '2000-13-01',
      '2000-01-32',
    ]) {
      expect(umurTahun(tidakSah, ACUAN)).toBeNull()
      expect(umurTahun('2000-01-01', tidakSah)).toBeNull()
    }
    expect(umurTahun('2030-01-01', ACUAN)).toBeNull()
  })
})

describe('sasaranDariTglLahir', () => {
  it.each([
    ['', null],
    ['2026-03-01', null],
    ['2020-10-10', null],
    ['2020-10-09', 'remaja'],
    ['2007-10-10', 'remaja'],
    ['2007-10-09', 'dewasa'],
    ['1966-10-10', 'dewasa'],
    ['1966-10-09', 'lansia'],
  ] as const)(
    'batas usia %s pada acuan menghasilkan %s',
    (tglLahir, ekspektasi) => {
      // Di bawah 6 tahun sengaja null karena bayi vs balita butuh presisi bulan.
      expect(sasaranDariTglLahir(tglLahir, ACUAN)).toBe(ekspektasi)
    },
  )
})
