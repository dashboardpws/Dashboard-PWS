import { describe, expect, it } from 'vitest'
import {
  susunUlangFieldSetelahDrag,
  susunUlangSectionSetelahDrag,
} from './drag-reorder'
import type { DraftField, DraftSection } from './types'

const sections: DraftSection[] = [
  { id: 's1', clientId: 's1', nama: 'S1', deskripsi: null, aktif: true },
  { id: 's2', clientId: 's2', nama: 'S2', deskripsi: null, aktif: true },
]

function buatField(clientId: string, sectionClientId: string): DraftField {
  return { clientId, sectionClientId } as unknown as DraftField
}

describe('susunUlangFieldSetelahDrag', () => {
  it('menyusun ulang dalam section dan memindahkan lintas section beserta sectionClientId', () => {
    const fields = [
      buatField('f1', 's1'),
      buatField('f2', 's1'),
      buatField('f3', 's2'),
    ]
    const hasil = susunUlangFieldSetelahDrag(sections, fields, {
      s1: ['f2'],
      s2: ['f3', 'f1'],
    })

    expect(hasil.map((f) => [f.clientId, f.sectionClientId])).toEqual([
      ['f2', 's1'],
      ['f3', 's2'],
      ['f1', 's2'],
    ])
  })

  it('mempertahankan field yang terlewat dan yatim di akhir tanpa duplikasi', () => {
    const fields = [
      buatField('fy', 's-hilang'),
      buatField('f1', 's1'),
      buatField('f2', 's1'),
    ]
    const hasil = susunUlangFieldSetelahDrag(sections, fields, {
      s1: ['f1', 'f1', 'tidak-ada'],
      s2: [],
    })

    expect(hasil.map((f) => [f.clientId, f.sectionClientId])).toEqual([
      ['f1', 's1'],
      ['fy', 's-hilang'],
      ['f2', 's1'],
    ])
  })
})

describe('susunUlangSectionSetelahDrag', () => {
  it('menyusun ulang section, mengabaikan duplikat/tak dikenal, dan menempelkan sisa di akhir', () => {
    const hasil = susunUlangSectionSetelahDrag(sections, [
      's2',
      's2',
      'tidak-ada',
    ])
    expect(hasil.map((s) => s.clientId)).toEqual(['s2', 's1'])
  })
})
