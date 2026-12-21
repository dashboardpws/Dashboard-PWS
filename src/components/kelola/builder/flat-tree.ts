import type { DraftSection, DraftField, FlatNode } from './types'

export type { FlatNode } from './types'

export const SECTION_GROUP = 'sections'

export function getOrphanFieldIds(
  sections: DraftSection[],
  fields: DraftField[],
): string[] {
  const ids = new Set(sections.map((s) => s.clientId))
  return fields
    .filter((f) => !ids.has(f.sectionClientId))
    .map((f) => f.clientId)
}

export function flattenDatar(
  sections: DraftSection[],
  fields: DraftField[],
): FlatNode[] {
  const fieldsBySection = new Map<string, DraftField[]>()
  for (const f of fields) {
    const list = fieldsBySection.get(f.sectionClientId) ?? []
    list.push(f)
    fieldsBySection.set(f.sectionClientId, list)
  }

  const flat: FlatNode[] = []
  // Pakai identitas objek, bukan clientId, agar field sah dan yatim ber-clientId sama tetap tampil.
  const fieldsInFlat = new Set<DraftField>()
  let index = 0

  for (const s of sections) {
    flat.push({
      kind: 'section',
      clientId: s.clientId,
      parentKey: null,
      index: index++,
    })
    for (const f of fieldsBySection.get(s.clientId) ?? []) {
      fieldsInFlat.add(f)
      flat.push({
        kind: 'field',
        clientId: f.clientId,
        parentKey: s.clientId,
        index: index++,
      })
    }
  }

  const sectionIds = new Set(sections.map((s) => s.clientId))
  for (const f of fields) {
    if (!fieldsInFlat.has(f) && !sectionIds.has(f.sectionClientId)) {
      flat.push({
        kind: 'field',
        clientId: f.clientId,
        parentKey: null,
        index: index++,
      })
    }
  }

  return flat
}
