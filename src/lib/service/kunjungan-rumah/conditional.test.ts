import { describe, expect, it } from 'vitest'
import { fieldSasaranAktif, isConditionalActive } from './conditional'
import type { ConditionalRule } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-form'

describe('isConditionalActive', () => {
  const checksRule: ConditionalRule = {
    trigger: 'skriningJiwa',
    kind: 'checks',
    dependents: ['skriningJiwaTempat'],
  }
  const valueRule: ConditionalRule = {
    trigger: 'merokok',
    kind: 'values',
    when: 'Aktif',
    dependents: ['konselingBerhenti'],
  }
  const nonEmptyRule: ConditionalRule = {
    trigger: 'keluhan',
    kind: 'values',
    whenNonEmpty: true,
    dependents: ['keluhanDetail'],
  }

  it.each([
    ['checks true', checksRule, {}, { skriningJiwa: true }, true],
    ['checks false', checksRule, {}, { skriningJiwa: false }, false],
    ['when cocok', valueRule, { merokok: 'Aktif' }, {}, true],
    ['when beda', valueRule, { merokok: 'Pasif' }, {}, false],
    ['whenNonEmpty terisi', nonEmptyRule, { keluhan: 'batuk' }, {}, true],
    ['whenNonEmpty whitespace', nonEmptyRule, { keluhan: '   ' }, {}, false],
  ])('%s -> %s', (_, rule, values, checks, expected) => {
    expect(isConditionalActive(rule, values, checks)).toBe(expected)
  })
})

describe('fieldSasaranAktif', () => {
  it('menyaring field berdasarkan visibilityRules dan mengaktifkan semua jika tanpa aturan', () => {
    const fields = [
      {
        id: 'pemicu',
        label: 'Pemicu',
        kind: 'text' as const,
        section: 'sasaran:kolom',
        required: false,
        active: true,
        order: 0,
      },
      {
        id: 'detail',
        label: 'Detail',
        kind: 'text' as const,
        section: 'sasaran:kolom',
        required: true,
        active: true,
        order: 1,
        visibilityRules: [
          {
            id: 'rule-1',
            targetType: 'field' as const,
            targetId: 'detail',
            triggerFieldId: 'pemicu',
            operator: 'eq' as const,
            nilaiAcuan: 'Ya',
            aktif: true,
            urutan: 0,
          },
        ],
      },
    ]

    expect(fieldSasaranAktif(fields, { pemicu: 'Ya' }, {})).toEqual(
      new Set(['pemicu', 'detail']),
    )
    expect(fieldSasaranAktif(fields, { pemicu: 'Tidak' }, {})).toEqual(
      new Set(['pemicu']),
    )
    expect(fieldSasaranAktif([fields[0]!], {}, {})).toEqual(new Set(['pemicu']))
  })
})
