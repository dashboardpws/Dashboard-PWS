import { describe, expect, it } from 'vitest'
import { TANPA_NILAI, barisGroup, formatNilaiJawaban } from './format-jawaban'

const OPSI = [
  { value: 'ya', label: 'Ya' },
  { value: 'tidak', label: null },
  { value: 'lain', label: 'Lainnya' },
]

function format(tipe: string, value: unknown, opsi = OPSI) {
  return formatNilaiJawaban({ tipe, value, opsi })
}

describe('formatNilaiJawaban', () => {
  it('membedakan angka 0, string kosong, null/undefined, dan objek tak terduga', () => {
    expect(format('number', 0)).toEqual({ teks: '0', kosong: false })
    expect(format('number', null)).toEqual({ teks: TANPA_NILAI, kosong: true })
    expect(format('text', '')).toEqual({ teks: '', kosong: true })
    expect(format('text', undefined)).toEqual({
      teks: TANPA_NILAI,
      kosong: true,
    })
    expect(format('text', { a: 1 }).teks).toBe('{"a":1}')
  })

  it('memetakan select/radio ke label opsi dengan fallback ke value mentah', () => {
    expect(format('select', 'ya').teks).toBe('Ya')
    expect(format('radio', 'tidak').teks).toBe('tidak')
    expect(format('select', 'hilang').teks).toBe('hilang')
    expect(format('select', null).kosong).toBe(true)
  })

  it('memetakan checkbox dan menyaring entri non-string', () => {
    expect(format('checkbox', ['ya', 'lain']).teks).toBe('Ya, Lainnya')
    expect(format('checkbox', ['ya', 3, null]).teks).toBe('Ya')
    expect(format('checkbox', [])).toEqual({ teks: TANPA_NILAI, kosong: true })
  })

  it('mengurutkan kolom group secara numerik dan mengabaikan kunci/bentuk tidak valid', () => {
    expect(
      barisGroup([{ kolom10: 'sepuluh', kolom2: 'dua', nama: 'abaikan' }]),
    ).toEqual([
      { kolom: 2, nilai: 'dua' },
      { kolom: 10, nilai: 'sepuluh' },
    ])
    expect(barisGroup('bukan array')).toEqual([])
    expect(barisGroup([1, 'dua', null])).toEqual([])
    expect(format('group', []).kosong).toBe(true)
    expect(format('group', [{ kolom1: 'A' }, { kolom1: 'B' }]).teks).toBe(
      'Kolom 1: A · Kolom 1: B',
    )
  })

  it('memformat lampiran image kosong dan terisi', () => {
    expect(format('image', null)).toEqual({ teks: TANPA_NILAI, kosong: true })
    expect(format('image', [])).toEqual({ teks: TANPA_NILAI, kosong: true })
    expect(
      format('image', [
        { name: 'a.jpg', path: 'form/a.jpg' },
        { name: 'b.jpg', path: 'form/b.jpg' },
      ]),
    ).toEqual({ teks: '2 foto terlampir', kosong: false })
  })
})
