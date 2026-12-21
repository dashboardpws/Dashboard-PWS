import { HASIL_KUNJUNGAN_RUMAH } from '@/lib/constants'
import {
  KUNJUNGAN_RUMAH_TEMPLATE_VERSION,
  aturanVisibilitasWarisan,
  labelSectionBawaan,
  resolveSectionKind,
} from './kunjungan-rumah-templates'
import type {
  KunjunganRumahFieldKind,
  KunjunganRumahLayoutGroup,
  KunjunganRumahSasaranTemplate,
  KunjunganRumahSection,
  KunjunganRumahSectionTemplate,
  KunjunganRumahTemplateField,
  KunjunganRumahTemplates,
  KunjunganRumahVisibilityRule,
} from './kunjungan-rumah-templates'
import { SASARAN_DEFS, SASARAN_KEYS } from './kunjungan-rumah-form'
import type { SasaranKey } from './kunjungan-rumah-form'

export const FORM_KUNJUNGAN_RUMAH = 'Form Kunjungan Rumah'

// Namespace <section>::<id> karena nama field wajib unik per versi form; dibongkar di kunjungan-rumah.server.ts.
export const PEMBATAS_NAMA_FIELD = '::'

export function namaFieldUnik(sectionNama: string, fieldId: string): string {
  return `${sectionNama}${PEMBATAS_NAMA_FIELD}${fieldId}`
}

const BUCKET_TO_SECTION: Record<string, KunjunganRumahSection> = {
  identitas: 'sasaran:identitas',
  kolom: 'sasaran:kolom',
  bools: 'sasaran:bools',
  baha: 'sasaran:baha',
}

const SasaranKeys = new Set<string>(SASARAN_KEYS)

export interface TemplateSectionRow {
  sectionId?: string
  nama: string
  label: string
  description?: string | null
  urutan: number
  aktif: boolean
  sectionKind?: string | null
  layoutGroups?: KunjunganRumahLayoutGroup[]
}

export interface TemplateQuestionRow {
  fieldId?: string
  sectionId?: string
  kode: string
  pertanyaan: string
  tipe: string
  bucket: string | null
  hint: string | null
  wajib: boolean
  urutan: number
  aktif: boolean
  opsi: string[]
  placeholder?: string | null
  columns?: number | null
  layoutGroup?: string | null
  visibilityRules?: KunjunganRumahVisibilityRule[]
}

export interface KunjunganRumahTemplateRows {
  formVersionId: string
  /** form_versions.version untuk tampilan saja, bukan cek kompatibilitas template. */
  versiDefinisi: number
  sections?: TemplateSectionRow[]
  questions: Record<string, TemplateQuestionRow[]>
}

function toField(
  row: TemplateQuestionRow,
  section: KunjunganRumahSection,
  order: number,
  sasaranKey?: SasaranKey,
): KunjunganRumahTemplateField {
  return {
    id: row.kode,
    ...(row.fieldId ? { runtimeId: row.fieldId } : {}),
    ...(row.sectionId ? { runtimeSectionId: row.sectionId } : {}),
    label: row.pertanyaan,
    kind: row.tipe as KunjunganRumahFieldKind,
    section,
    ...(sasaranKey ? { sasaranKey } : {}),
    required: row.wajib,
    active: row.aktif,
    order,
    options: row.opsi.length > 0 ? row.opsi : undefined,
    hint: row.hint || undefined,
    ...(row.placeholder ? { placeholder: row.placeholder } : {}),
    ...(row.columns != null ? { columns: row.columns } : {}),
    ...(row.layoutGroup ? { layoutGroup: row.layoutGroup } : {}),
    ...(row.visibilityRules ? { visibilityRules: row.visibilityRules } : {}),
  }
}

function sanitizeLayoutGroups(
  groups: KunjunganRumahLayoutGroup[] | undefined,
): KunjunganRumahLayoutGroup[] {
  if (!groups) return []
  return groups
    .filter(
      (g) =>
        typeof g.key === 'string' &&
        !!g.key &&
        typeof g.label === 'string' &&
        typeof g.order === 'number' &&
        Number.isFinite(g.order),
    )
    .map((g) => ({ key: g.key, label: g.label, order: g.order }))
}

// Baris tipe "group" dilewati dan order dihitung ulang karena grup menggeser urutan di DB.
export function templateFromRows(
  rows: KunjunganRumahTemplateRows,
): KunjunganRumahTemplates {
  const plain: Record<string, KunjunganRumahTemplateField[]> = {
    keluargaInfo: [],
    anggota: [],
    sanitasi: [],
    masalah: [],
    hasil: [],
  }

  const sasaran = {} as Record<SasaranKey, KunjunganRumahSasaranTemplate>

  for (const key of SASARAN_KEYS) {
    const def = SASARAN_DEFS.find((d) => d.key === key)
    if (!def) throw new Error(`Sasaran "${key}" tidak ada di SASARAN_DEFS`)
    sasaran[key] = {
      label: def.label,
      fields: [],
      layoutGroups: [],
      prioritasDefault: [...def.prioritasDefault],
    }
  }

  for (const sectionNama of Object.keys(rows.questions)) {
    const list = rows.questions[sectionNama] ?? []
    const leaves = list
      .filter((row) => row.tipe !== 'group')
      .sort((a, b) => a.urutan - b.urutan)

    if (SasaranKeys.has(sectionNama)) {
      const key = sectionNama as SasaranKey
      const target = sasaran[key]

      const def = SASARAN_DEFS.find((sasaranDef) => sasaranDef.key === key)
      const fallbackRules = aturanVisibilitasWarisan(key, def?.conditionals)
      target.fields = leaves.map((row, index) => {
        const section = row.bucket ? BUCKET_TO_SECTION[row.bucket] : undefined
        if (!section) {
          throw new Error(
            `Question "${row.kode}" pada section ${sectionNama} punya bucket tidak valid: ${row.bucket}`,
          )
        }
        const field = toField(row, section, index, key)
        if (!row.visibilityRules?.length) {
          field.visibilityRules = fallbackRules.filter(
            (rule) => rule.targetId === field.id,
          )
        }
        return field
      })
      const meta = rows.sections?.find(
        (section) => section.nama === sectionNama,
      )
      if (meta?.layoutGroups)
        target.layoutGroups = sanitizeLayoutGroups(meta.layoutGroups)
      continue
    }

    if (sectionNama in plain) {
      plain[sectionNama] = leaves.map((row, index) =>
        toField(row, sectionNama, index),
      )
    }
  }

  const sectionMeta = new Map<string, TemplateSectionRow>()
  for (const meta of rows.sections ?? []) {
    if (!sectionMeta.has(meta.nama)) sectionMeta.set(meta.nama, meta)
  }

  let sasaranOrder = Number.POSITIVE_INFINITY
  for (const meta of rows.sections ?? []) {
    if (resolveSectionKind(meta.nama, meta.sectionKind) === 'sasaran') {
      sasaranOrder = Math.min(sasaranOrder, meta.urutan)
    }
  }
  if (!Number.isFinite(sasaranOrder)) sasaranOrder = 3

  const sections: KunjunganRumahSectionTemplate[] = []
  const urutanTerakhir = (rows.sections ?? []).reduce(
    (max, meta) => Math.max(max, meta.urutan),
    -1,
  )
  let urutanFallback = urutanTerakhir + 1

  const pushSection = (meta: TemplateSectionRow): void => {
    const kind = resolveSectionKind(meta.nama, meta.sectionKind)
    if (kind === 'sasaran' || kind === 'penyimpanan') return

    const list = rows.questions[meta.nama] ?? []
    const leaves = list
      .filter((row) => row.tipe !== 'group')
      .sort((a, b) => a.urutan - b.urutan)

    let fields: KunjunganRumahTemplateField[]
    switch (kind) {
      case 'keluarga':
        fields = plain.keluargaInfo ?? []
        break
      case 'anggota':
        fields = plain.anggota ?? []
        break
      case 'sanitasi':
        fields = plain.sanitasi ?? []
        break
      case 'masalah':
        fields = plain.masalah ?? []
        break
      case 'hasil':
        fields = plain.hasil ?? []
        break
      default:
        fields = leaves.map((row, index) => toField(row, meta.nama, index))
    }

    sections.push({
      name: meta.nama,
      label: meta.label || labelSectionBawaan(meta.nama),
      description: meta.description ?? null,
      kind,
      order: meta.urutan,
      active: meta.aktif,
      fields,
      layoutGroups: sanitizeLayoutGroups(meta.layoutGroups),
      ...(meta.sectionId ? { runtimeId: meta.sectionId } : {}),
    })
  }

  for (const meta of rows.sections ?? []) {
    pushSection(meta)
  }

  for (const sectionNama of Object.keys(rows.questions)) {
    if (sectionMeta.has(sectionNama)) continue
    if (SasaranKeys.has(sectionNama)) continue
    pushSection({
      nama: sectionNama,
      label: labelSectionBawaan(sectionNama),
      urutan: urutanFallback++,
      aktif: true,
    })
  }

  // Tambal section hasil untuk definisi lama sebelum seeder menyertakannya agar kartu Hasil/TTD tetap tampil.
  if (!sections.some((section) => section.kind === 'hasil')) {
    const masalah = sections.find((section) => section.kind === 'masalah')
    sections.push({
      name: 'hasil',
      label: labelSectionBawaan('hasil'),
      description: null,
      kind: 'hasil',
      order: masalah ? masalah.order + 1 : urutanFallback++,
      active: true,
      fields: [],
      layoutGroups: [],
    })
  }

  sections.sort((a, b) => a.order - b.order)
  const sectionHasil = sections.find((section) => section.kind === 'hasil')
  const fieldHasil = sectionHasil?.fields.find(
    (field) => field.kind === 'select',
  )
  const hasilOpsi = fieldHasil
    ? fieldHasil.active
      ? (fieldHasil.options ?? [])
      : []
    : [...HASIL_KUNJUNGAN_RUMAH]
  const hasilWajib = fieldHasil
    ? fieldHasil.active && fieldHasil.required
    : true

  return {
    version: KUNJUNGAN_RUMAH_TEMPLATE_VERSION,
    keluargaInfo: plain.keluargaInfo ?? [],
    anggota: plain.anggota ?? [],
    sanitasi: plain.sanitasi ?? [],
    sasaran,
    masalah: plain.masalah ?? [],
    sections,
    sasaranOrder,
    hasilOpsi,
    hasilWajib,
  }
}
