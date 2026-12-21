import type {
  FieldRuntime,
  OpsiDinamisRuntime,
  OpsiRuntime,
  SectionRuntime,
} from '@/lib/server/survey/form-runtime.server'
import type {
  DraftField,
  DraftFormDocument,
  DraftOpsi,
} from '@/components/kelola/builder/types'
import { kolomGroupDefault } from '@/lib/form-builder/group-columns'
import {
  SUMBER_CARI_WARGA,
  SUMBER_SUGGEST,
  cariSumber,
  opsiEnum,
} from '@/lib/service/form-builder/sumber-opsi'
import { keCamelCase } from '@/lib/service/form-builder/validasi'

export interface DefinisiPratinjau {
  sections: SectionRuntime[]
  fieldYatim: FieldRuntime[]
}

function opsiKeRuntime(opsi: readonly DraftOpsi[]): OpsiRuntime[] {
  return opsi.map((o, urutan) => {
    const label = o.label.trim()
    const value = o.value.trim() || keCamelCase(label)
    return {
      value,
      label: label || value,
      urutan,
      aktif: o.aktif,
    }
  })
}

function opsiLokal(field: DraftField): OpsiDinamisRuntime[] | null {
  if (!field.optionSourceType) return null

  if (field.optionSourceType === SUMBER_SUGGEST) {
    return opsiKeRuntime(field.opsi).map((o) => ({
      value: o.value,
      label: o.label ?? o.value,
    }))
  }

  const source = cariSumber(field.optionSourceType, field.optionSourceKey)
  if (!source || source.perluServer) return null

  const opsi = opsiEnum(source.key)
  if (!opsi) return null

  return opsi.map((o, i) => ({ value: o.value, label: o.label, urutan: i }))
}

export function fieldKeRuntime(
  field: DraftField,
  urutan: number,
): FieldRuntime {
  return {
    id: field.clientId,
    nama: field.nama.trim() || keCamelCase(field.label),
    label: field.label.trim() || field.nama.trim() || '(tanpa label)',
    tipe: field.tipe,
    deskripsi: field.deskripsi?.trim() ?? null,
    placeholder: field.placeholder?.trim() ?? null,
    wajib: field.wajib,
    urutan,
    jumlahKolom: field.jumlahKolom,
    groupColumns:
      field.tipe === 'group'
        ? (field.groupColumns ?? kolomGroupDefault(field.jumlahKolom ?? 1))
        : [],
    aktif: field.aktif,
    opsi: opsiKeRuntime(field.opsi),
    opsiDinamis: opsiLokal(field),
    sumberOpsiTidakDikenali: Boolean(
      field.optionSourceType &&
      !cariSumber(field.optionSourceType, field.optionSourceKey),
    ),
    sumberOpsiLabel:
      cariSumber(field.optionSourceType, field.optionSourceKey)?.label ?? null,
    saran:
      field.optionSourceType === SUMBER_SUGGEST
        ? opsiKeRuntime(field.opsi).map((o) => o.label ?? o.value)
        : [],
    cariWarga:
      field.optionSourceType === SUMBER_CARI_WARGA
        ? (cariSumber(field.optionSourceType, field.optionSourceKey)?.kolom ??
          null)
        : null,
  }
}

export function draftKeRuntime(document: DraftFormDocument): DefinisiPratinjau {
  const sectionsAktif = document.sections.filter((s) => s.aktif)
  const idsSectionAktif = new Set(sectionsAktif.map((s) => s.clientId))
  const idsSectionAda = new Set(document.sections.map((s) => s.clientId))

  const fieldsAktif = document.fields.filter(
    (f) => f.aktif && idsSectionAktif.has(f.sectionClientId),
  )

  const sections: SectionRuntime[] = sectionsAktif.map((s, urutan) => ({
    id: s.clientId,
    nama: s.nama.trim() || '(section tanpa nama)',
    deskripsi: s.deskripsi?.trim() ?? null,
    urutan,
    fields: fieldsAktif
      .filter((f) => f.sectionClientId === s.clientId)
      .map((f, i) => fieldKeRuntime(f, i)),
  }))

  const fieldYatim = document.fields
    .filter((f) => f.aktif && !idsSectionAda.has(f.sectionClientId))
    .map((f, urutan) => fieldKeRuntime(f, urutan))

  return { sections, fieldYatim }
}
