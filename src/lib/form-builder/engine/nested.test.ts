import { describe, expect, it } from 'vitest'
import { deleteNestedValue, getNestedValue, setNestedValue } from './nested'

describe('nested utils', () => {
  it('getNestedValue membaca path sederhana, bersarang, dan mengembalikan undefined jika hilang', () => {
    const obj = {
      nama: 'Budi',
      info: { namaKK: 'Budi', nik: '1234567890123456' },
    }
    expect(getNestedValue(obj, 'nama')).toBe('Budi')
    expect(getNestedValue(obj, 'info.nik')).toBe('1234567890123456')
    expect(getNestedValue(obj, 'info.tidakada')).toBeUndefined()
    expect(getNestedValue(obj, 'nama.dalam')).toBeUndefined()
  })

  it('setNestedValue memperbarui secara immutable, menjaga tetangga, dan membuat objek perantara', () => {
    const obj: Record<string, unknown> = {
      info: { namaKK: 'Budi', nik: '123' },
      sanitasi: { jambanSaniter: 'ada' },
    }

    const updated = setNestedValue(obj, 'info.alamat', 'Jl. Baru')
    expect(updated).toEqual({
      info: { namaKK: 'Budi', nik: '123', alamat: 'Jl. Baru' },
      sanitasi: { jambanSaniter: 'ada' },
    })
    expect((obj.info as Record<string, unknown>).alamat).toBeUndefined()

    const created = setNestedValue({ nama: 'Budi' }, 'baru.nik', '123')
    expect(created).toEqual({ nama: 'Budi', baru: { nik: '123' } })
  })

  it('deleteNestedValue menghapus path bersarang secara immutable tanpa menghapus tetangga', () => {
    const obj: Record<string, unknown> = {
      info: { namaKK: 'Budi', nik: '123', alamat: 'Jl. Test' },
    }
    const result = deleteNestedValue(obj, 'info.alamat')

    expect(result).toEqual({ info: { namaKK: 'Budi', nik: '123' } })
    expect((obj.info as Record<string, unknown>).alamat).toBe('Jl. Test')
    expect(deleteNestedValue(obj, 'tidakAda')).toBe(obj)
    expect(deleteNestedValue(obj, 'info.tidakAda')).toBe(obj)
  })
})
