import { describe, expect, it } from 'vitest'
import { buatKodePrioritas } from './prioritas'

describe('buatKodePrioritas', () => {
  const data = [
    { id: 1, kode: 'TB', nama: 'Tuberkulosis', urutan: 1, aktif: true },
    { id: 2, kode: 'TB_2', nama: 'Tuberkulosis 2', urutan: 2, aktif: true },
  ]

  it('menormalkan nama ke kode huruf besar dan fallback jika tanpa alfanumerik', () => {
    expect(buatKodePrioritas('Ibu Hamil & Balita!', [])).toBe(
      'IBU_HAMIL_BALITA',
    )
    expect(buatKodePrioritas('!!!', [])).toBe('PRIORITAS')
  })

  it('menambahkan akhiran angka unik saat kode sudah dipakai', () => {
    expect(buatKodePrioritas('TB', data)).toBe('TB_3')
  })
})
