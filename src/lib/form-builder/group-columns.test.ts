import { describe, expect, it } from 'vitest'
import {
  buatKolomDariPalette,
  buatKolomDariTemplate,
  hapusKolomGroup,
  hitungSpanGeserBatas,
  snapKolomKeGroup,
  susunBarisGroup,
  terapkanPresetBaris,
  ubahSpanKolomGroup,
} from './group-columns'
import type { GroupColumnDefinition } from './group-columns'
import { TEMPLATE_FIELD } from '@/lib/service/form-builder/template-field'

function col(
  key: string,
  partial: Partial<GroupColumnDefinition> = {},
): GroupColumnDefinition {
  return {
    key,
    label: key,
    type: 'text',
    options: [],
    ...partial,
  }
}

describe('group-columns snap layout', () => {
  it('membagi data lama tanpa row/span menjadi 2 kolom per baris dan 12 kolom jika ganjil sendiri', () => {
    const baris = susunBarisGroup([col('a'), col('b'), col('c')])
    expect(baris).toHaveLength(2)
    expect(baris[0]?.map((c) => [c.key, c.span])).toEqual([
      ['a', 6],
      ['b', 6],
    ])
    expect(baris[1]?.map((c) => [c.key, c.span])).toEqual([['c', 12]])
  })

  it('snap kiri dan kanan membelah baris secara seimbang hingga maksimal 4 kolom per baris', () => {
    let cols = snapKolomKeGroup([], col('a'), { posisi: 'kosong' })
    expect(cols.map((c) => [c.key, c.row, c.span])).toEqual([['a', 0, 12]])

    cols = snapKolomKeGroup(cols, col('b'), { posisi: 'kanan', targetKey: 'a' })
    expect(cols.map((c) => [c.key, c.row, c.span])).toEqual([
      ['a', 0, 6],
      ['b', 0, 6],
    ])

    cols = snapKolomKeGroup(cols, col('c'), { posisi: 'kiri', targetKey: 'a' })
    expect(cols.map((c) => [c.key, c.row, c.span])).toEqual([
      ['c', 0, 4],
      ['a', 0, 4],
      ['b', 0, 4],
    ])

    cols = snapKolomKeGroup(cols, col('d'), { posisi: 'kanan', targetKey: 'b' })
    expect(cols.map((c) => [c.key, c.row, c.span])).toEqual([
      ['c', 0, 3],
      ['a', 0, 3],
      ['b', 0, 3],
      ['d', 0, 3],
    ])

    // Baris ke-0 sudah 4 kolom -> snap kanan membuat baris baru di bawahnya.
    cols = snapKolomKeGroup(cols, col('e'), { posisi: 'kanan', targetKey: 'd' })
    expect(cols.find((c) => c.key === 'e')).toMatchObject({ row: 1, span: 12 })
  })

  it('memindahkan kolom yang sudah ada antar baris dan menyeimbangkan baris yang ditinggalkan', () => {
    const awal: GroupColumnDefinition[] = [
      col('a', { row: 0, span: 6 }),
      col('b', { row: 0, span: 6 }),
      col('c', { row: 1, span: 12 }),
    ]

    const pindah = snapKolomKeGroup(awal, awal[1]!, {
      posisi: 'kiri',
      targetKey: 'c',
    })
    expect(pindah.map((c) => [c.key, c.row, c.span])).toEqual([
      ['a', 0, 12],
      ['b', 1, 6],
      ['c', 1, 6],
    ])

    const keAtas = snapKolomKeGroup(pindah, pindah[1]!, {
      posisi: 'atas',
      rowIndex: 0,
    })
    expect(keAtas.map((c) => [c.key, c.row, c.span])).toEqual([
      ['b', 0, 12],
      ['a', 1, 12],
      ['c', 2, 12],
    ])
  })

  it('ubahSpanKolomGroup menyeimbangkan rekan sebaris dan memecah baris bila diperbesar ke Penuh', () => {
    const dua = [col('a', { row: 0, span: 6 }), col('b', { row: 0, span: 6 })]
    const sepertiga = ubahSpanKolomGroup(dua, 'a', 4)
    expect(sepertiga.map((c) => [c.key, c.row, c.span])).toEqual([
      ['a', 0, 4],
      ['b', 0, 8],
    ])

    const penuh = ubahSpanKolomGroup(sepertiga, 'a', 12)
    expect(penuh.map((c) => [c.key, c.row, c.span])).toEqual([
      ['a', 0, 12],
      ['b', 1, 12],
    ])

    const preset = terapkanPresetBaris(dua, 0, [9, 3])
    expect(preset.map((c) => [c.key, c.span])).toEqual([
      ['a', 9],
      ['b', 3],
    ])
  })

  it('hapusKolomGroup memperlebar sisa kolom di baris dan buatKolomDariTemplate menyalin enum proper-case', () => {
    const dua = [col('a', { row: 0, span: 6 }), col('b', { row: 0, span: 6 })]
    const sisa = hapusKolomGroup(dua, 'a')
    expect(sisa.map((c) => [c.key, c.row, c.span])).toEqual([['b', 0, 12]])

    const radio = buatKolomDariPalette('radio', new Set(['radio']))
    expect(radio.key).toBe('radio2')
    expect(radio.options).toEqual(['Pilihan 1', 'Pilihan 2'])

    const tplKawin = TEMPLATE_FIELD.find((t) => t.id === 'enum-status-kawin')!
    const kolKawin = buatKolomDariTemplate(tplKawin, new Set())
    expect(kolKawin?.options).toEqual([
      'Belum Kawin',
      'Kawin',
      'Cerai Mati',
      'Cerai Hidup',
    ])
  })

  it('hitungSpanGeserBatas hanya mengubah sepasang kolom yang mengapit pemisah dan menjaga kolom lain tetap', () => {
    // Kasus regresi: baris 1/4 1/2 1/4 ([3, 6, 3]) saat pemisah kanan dipegang tidak boleh mengubah kolom 1 jadi 6.
    expect(hitungSpanGeserBatas([3, 6, 3], 1, 9)).toEqual([3, 6, 3])
    expect(hitungSpanGeserBatas([3, 6, 3], 1, 6)).toEqual([3, 3, 6])
    expect(hitungSpanGeserBatas([3, 6, 3], 1, 7)).toEqual([3, 4, 5])
    expect(hitungSpanGeserBatas([3, 6, 3], 1, 11)).toEqual([3, 7, 2])

    // Baris 3 kolom sama rata: pemisah kiri hanya ubah kolom 1 & 2, pemisah kanan hanya ubah kolom 2 & 3.
    expect(hitungSpanGeserBatas([4, 4, 4], 0, 6)).toEqual([6, 2, 4])
    expect(hitungSpanGeserBatas([4, 4, 4], 1, 7)).toEqual([4, 3, 5])

    // Baris [6, 3, 3]: pemisah kanan tetap bisa mengubah kolom 2 & 3 tanpa menyentuh kolom 1.
    expect(hitungSpanGeserBatas([6, 3, 3], 1, 8)).toEqual([6, 2, 4])
    expect(hitungSpanGeserBatas([6, 3, 3], 1, 10)).toEqual([6, 4, 2])

    // Baris 2 kolom dan 4 kolom dibatasi minimum 2 kolom per field.
    expect(hitungSpanGeserBatas([6, 6], 0, 1)).toEqual([2, 10])
    expect(hitungSpanGeserBatas([6, 6], 0, 11)).toEqual([10, 2])
    expect(hitungSpanGeserBatas([3, 3, 3, 3], 1, 7)).toEqual([3, 4, 2, 3])
  })
})
