import { describe, expect, it } from 'vitest'
import { cariSectionTargetUntukPalette } from './drag-target'
import type { DraftField, DraftSection } from './types'

const sections = [
  { clientId: 's1' },
  { clientId: 's2' },
] as unknown as DraftSection[]

const fields = [
  { clientId: 'f1', sectionClientId: 's1' },
  { clientId: 'fy', sectionClientId: 's-hilang' },
] as unknown as DraftField[]

describe('cariSectionTargetUntukPalette', () => {
  it('mengembalikan section target langsung atau section induk dari target field', () => {
    expect(
      cariSectionTargetUntukPalette(
        { kind: 'section', clientId: 's2' },
        sections,
        fields,
      ),
    ).toBe('s2')
    expect(
      cariSectionTargetUntukPalette(
        { kind: 'field', clientId: 'f1' },
        sections,
        fields,
      ),
    ).toBe('s1')
  })

  it('mengembalikan null jika target tidak valid, tidak ditemukan, atau field yatim', () => {
    expect(cariSectionTargetUntukPalette({}, sections, fields)).toBeNull()
    expect(
      cariSectionTargetUntukPalette(
        { kind: 'section', clientId: 's-hilang' },
        sections,
        fields,
      ),
    ).toBeNull()
    expect(
      cariSectionTargetUntukPalette(
        { kind: 'field', clientId: 'f-hilang' },
        sections,
        fields,
      ),
    ).toBeNull()
    expect(
      cariSectionTargetUntukPalette(
        { kind: 'field', clientId: 'fy' },
        sections,
        fields,
      ),
    ).toBeNull()
  })
})
