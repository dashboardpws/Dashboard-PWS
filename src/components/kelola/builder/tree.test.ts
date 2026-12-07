import { describe, expect, it } from 'vitest'
import { flattenDatar, getOrphanFieldIds } from './tree'
import type { DraftField, DraftSection } from './types'

function section(clientId: string): DraftSection {
  return { clientId } as unknown as DraftSection
}

function field(clientId: string, sectionClientId: string): DraftField {
  return { clientId, sectionClientId } as unknown as DraftField
}

describe('getOrphanFieldIds', () => {
  it('mengembalikan field yang section-nya tidak ada sesuai urutan input', () => {
    const sections = [section('s1')]
    const fields = [
      field('f1', 's1'),
      field('f9', 's-hilang'),
      field('f2', 's-lain'),
    ]
    expect(getOrphanFieldIds(sections, fields)).toEqual(['f9', 'f2'])
    expect(getOrphanFieldIds([section('s1')], [field('f1', 's1')])).toEqual([])
  })
})

describe('flattenDatar', () => {
  it('menyusun section dan field dengan parentKey dan index berurutan dari 0', () => {
    const flat = flattenDatar(
      [section('s1'), section('s2'), section('s3')],
      [field('c', 's1'), field('a', 's1'), field('f3', 's3')],
    )

    expect(flat).toEqual([
      { kind: 'section', clientId: 's1', parentKey: null, index: 0 },
      { kind: 'field', clientId: 'c', parentKey: 's1', index: 1 },
      { kind: 'field', clientId: 'a', parentKey: 's1', index: 2 },
      { kind: 'section', clientId: 's2', parentKey: null, index: 3 },
      { kind: 'section', clientId: 's3', parentKey: null, index: 4 },
      { kind: 'field', clientId: 'f3', parentKey: 's3', index: 5 },
    ])
  })

  it('menempelkan field yatim di akhir dengan parentKey null tanpa membuangnya', () => {
    const flat = flattenDatar(
      [section('s1')],
      [field('f1', 's1'), field('yatim1', 's-hilang'), field('yatim2', 'lain')],
    )

    expect(flat).toEqual([
      { kind: 'section', clientId: 's1', parentKey: null, index: 0 },
      { kind: 'field', clientId: 'f1', parentKey: 's1', index: 1 },
      { kind: 'field', clientId: 'yatim1', parentKey: null, index: 2 },
      { kind: 'field', clientId: 'yatim2', parentKey: null, index: 3 },
    ])
  })

  it('tidak membuang field yatim yang clientId-nya sama dengan field sah', () => {
    // Identitas objek dipakai agar draft korup dengan clientId ganda tetap terlihat semua.
    const flat = flattenDatar(
      [section('s1')],
      [field('f1', 's1'), field('f1', 's-hilang')],
    )
    expect(flat).toEqual([
      { kind: 'section', clientId: 's1', parentKey: null, index: 0 },
      { kind: 'field', clientId: 'f1', parentKey: 's1', index: 1 },
      { kind: 'field', clientId: 'f1', parentKey: null, index: 2 },
    ])
  })
})
