import { describe, expect, it } from 'vitest'
import { evaluasiVisibilitas } from './visibilitas'
import type { RuleVisibilitas } from './types'

function buatRule(partial: Partial<RuleVisibilitas> = {}): RuleVisibilitas {
  return {
    id: 'v1',
    targetType: 'field',
    targetId: 'f2',
    triggerFieldId: 'pilih',
    operator: 'eq',
    nilaiAcuan: 'Ya',
    aktif: true,
    urutan: 0,
    ...partial,
  }
}

describe('evaluasiVisibilitas', () => {
  it('semua field dan section aktif secara default tanpa toClear', () => {
    const result = evaluasiVisibilitas({
      answers: {},
      rules: [],
      allFieldIds: ['f1', 'f2'],
      allSectionIds: ['s1'],
    })

    expect([...result.fieldAktif]).toEqual(['f1', 'f2'])
    expect([...result.sectionAktif]).toEqual(['s1'])
    expect(result.toClearField.size).toBe(0)
    expect(result.toClearSection.size).toBe(0)
  })

  it('menyembunyikan field dan section saat rule tidak cocok serta mengisi toClear', () => {
    const rules = [
      buatRule({ targetType: 'field', targetId: 'f2' }),
      buatRule({ id: 'v2', targetType: 'section', targetId: 's2' }),
    ]

    const tersembunyi = evaluasiVisibilitas({
      answers: { pilih: 'Tidak' },
      rules,
      allFieldIds: ['f1', 'f2'],
      allSectionIds: ['s1', 's2'],
    })
    expect(tersembunyi.fieldAktif.has('f2')).toBe(false)
    expect(tersembunyi.toClearField.has('f2')).toBe(true)
    expect(tersembunyi.sectionAktif.has('s2')).toBe(false)
    expect(tersembunyi.toClearSection.has('s2')).toBe(true)

    const tampil = evaluasiVisibilitas({
      answers: { pilih: 'Ya' },
      rules,
      allFieldIds: ['f1', 'f2'],
      allSectionIds: ['s1', 's2'],
    })
    expect(tampil.fieldAktif.has('f2')).toBe(true)
    expect(tampil.toClearField.size).toBe(0)
    expect(tampil.sectionAktif.has('s2')).toBe(true)
    expect(tampil.toClearSection.size).toBe(0)
  })

  it('mendukung operator kosong, tidak_kosong, in, dan nin', () => {
    const evalSatu = (
      answers: Record<string, unknown>,
      rule: Partial<RuleVisibilitas>,
    ) =>
      evaluasiVisibilitas({
        answers,
        rules: [buatRule(rule)],
        allFieldIds: ['f2'],
        allSectionIds: [],
      }).fieldAktif.has('f2')

    expect(
      evalSatu({ pilih: '  ' }, { operator: 'kosong', nilaiAcuan: null }),
    ).toBe(true)
    expect(
      evalSatu({ pilih: 'ada' }, { operator: 'kosong', nilaiAcuan: null }),
    ).toBe(false)
    expect(
      evalSatu({ pilih: '' }, { operator: 'tidak_kosong', nilaiAcuan: null }),
    ).toBe(false)
    expect(
      evalSatu(
        { pilih: 'ada' },
        { operator: 'tidak_kosong', nilaiAcuan: null },
      ),
    ).toBe(true)
    expect(
      evalSatu({ pilih: 'B' }, { operator: 'in', nilaiAcuan: ['A', 'B'] }),
    ).toBe(true)
    expect(
      evalSatu({ pilih: 'B' }, { operator: 'nin', nilaiAcuan: ['A', 'B'] }),
    ).toBe(false)
  })

  it('mendukung nested path untuk triggerFieldId', () => {
    const result = evaluasiVisibilitas({
      answers: { info: { status: 'Ya' } },
      rules: [buatRule({ triggerFieldId: 'info.status' })],
      allFieldIds: ['f2'],
      allSectionIds: [],
    })
    expect(result.fieldAktif.has('f2')).toBe(true)
  })

  it('menggabungkan beberapa rule per target dengan AND dan mengabaikan rule nonaktif', () => {
    const result = evaluasiVisibilitas({
      answers: { pilih1: 'Ya', pilih2: 'Tidak' },
      rules: [
        buatRule({ id: 'v1', triggerFieldId: 'pilih1', urutan: 0 }),
        buatRule({ id: 'v2', triggerFieldId: 'pilih2', urutan: 1 }),
      ],
      allFieldIds: ['f2'],
      allSectionIds: [],
    })
    expect(result.fieldAktif.has('f2')).toBe(false)

    const nonaktif = evaluasiVisibilitas({
      answers: { pilih1: 'Tidak' },
      rules: [buatRule({ triggerFieldId: 'pilih1', aktif: false })],
      allFieldIds: ['f2'],
      allSectionIds: [],
    })
    expect(nonaktif.fieldAktif.has('f2')).toBe(true)
  })
})
