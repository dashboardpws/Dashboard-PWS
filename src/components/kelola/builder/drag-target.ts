import type {
  DraftField,
  DraftSection,
} from '@/components/kelola/builder/types'

export interface TargetDataDrag {
  kind?: string
  clientId?: string
}

export function cariSectionTargetUntukPalette(
  targetData: TargetDataDrag,
  sections: DraftSection[],
  fields: DraftField[],
): string | null {
  let targetSection: string | null = null

  if (targetData.kind === 'section' && targetData.clientId) {
    targetSection = targetData.clientId
  } else if (targetData.kind === 'field' && targetData.clientId) {
    targetSection =
      fields.find((f) => f.clientId === targetData.clientId)?.sectionClientId ??
      null
  }

  if (!targetSection) return null
  if (!sections.some((s) => s.clientId === targetSection)) return null

  return targetSection
}
