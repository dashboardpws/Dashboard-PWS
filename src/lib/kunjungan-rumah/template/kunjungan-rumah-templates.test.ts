import { describe, expect, it } from 'vitest'
import {
  createDefaultKunjunganRumahTemplates,
  validateKunjunganRumahTemplates,
} from './kunjungan-rumah-templates'

describe('validateKunjunganRumahTemplates', () => {
  it('terima hasil createDefaultKunjunganRumahTemplates', () => {
    expect(
      validateKunjunganRumahTemplates(createDefaultKunjunganRumahTemplates()),
    ).toBe(true)
  })

  it('tolak version salah atau bentuk tidak valid', () => {
    expect(
      validateKunjunganRumahTemplates({
        ...createDefaultKunjunganRumahTemplates(),
        version: 999,
      }),
    ).toBe(false)
    expect(validateKunjunganRumahTemplates(null)).toBe(false)
    expect(validateKunjunganRumahTemplates({})).toBe(false)
  })

  it('tolak id duplikat', () => {
    const tpl = createDefaultKunjunganRumahTemplates()
    tpl.keluargaInfo.push({ ...tpl.keluargaInfo[0]! })
    expect(validateKunjunganRumahTemplates(tpl)).toBe(false)
  })

  it('tolak select tanpa opsi', () => {
    const tpl = createDefaultKunjunganRumahTemplates()
    const sel = tpl.anggota.find((f) => f.kind === 'select')!
    sel.options = []
    expect(validateKunjunganRumahTemplates(tpl)).toBe(false)
  })

  it('tolak hasilOpsi kosong', () => {
    expect(
      validateKunjunganRumahTemplates({
        ...createDefaultKunjunganRumahTemplates(),
        hasilOpsi: [],
      }),
    ).toBe(false)
  })

  it('tolak kind tak dikenal', () => {
    const tpl = createDefaultKunjunganRumahTemplates()
    tpl.masalah.push({
      id: 'x',
      label: 'X',
      kind: 'video',
      section: 'masalah',
      required: false,
      active: true,
      order: 99,
    } as unknown as (typeof tpl.masalah)[number])
    expect(validateKunjunganRumahTemplates(tpl)).toBe(false)
  })
})
