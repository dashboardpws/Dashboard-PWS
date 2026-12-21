import { keCamelCase } from '@/lib/service/form-builder/validasi'
import type {
  BuildFormVersionInput,
  DraftFormDocument,
} from '@/components/kelola/builder/types'

export function normalisasiPayloadBuild(
  dokumen: DraftFormDocument,
): BuildFormVersionInput {
  const sectionsPayload = dokumen.sections.map((s) => ({
    clientId: s.clientId,
    id: s.id,
    nama: s.nama.trim(),
    deskripsi: s.deskripsi?.trim() ?? null,
    aktif: s.aktif,
  }))

  const fieldsPayload = dokumen.fields.map((f) => {
    const label = f.label.trim()
    const groupColumns =
      f.tipe === 'group' && f.groupColumns
        ? f.groupColumns.map((col) => {
            const colLabel = col.label.trim()
            return {
              ...col,
              key: col.key.trim() || keCamelCase(colLabel),
              label: colLabel,
              options: col.options.map((o) => o.trim()).filter(Boolean),
            }
          })
        : f.groupColumns
    return {
      clientId: f.clientId,
      id: f.id,
      sectionClientId: f.sectionClientId,
      nama: f.nama.trim() || keCamelCase(label),
      label,
      tipe: f.tipe,
      wajib: f.wajib,
      aktif: f.aktif,
      placeholder: f.placeholder?.trim() ?? null,
      deskripsi: f.deskripsi?.trim() ?? null,
      jumlahKolom:
        f.tipe === 'group'
          ? (groupColumns?.length ?? f.jumlahKolom)
          : f.jumlahKolom,
      groupColumns,
      bucket: f.bucket ?? null,
      optionSourceType: f.optionSourceType,
      optionSourceKey: f.optionSourceKey,
      opsi: f.opsi.map((o, idx) => {
        const labelOpsi = o.label.trim()
        const valueOpsi = o.value.trim() || keCamelCase(labelOpsi)
        return {
          value: valueOpsi,
          label: labelOpsi || valueOpsi,
          urutan: idx,
          aktif: o.aktif,
        }
      }),
    }
  })

  return {
    formVersionId: dokumen.formVersionId,
    sections: sectionsPayload,
    fields: fieldsPayload,
    rulesAutofill: dokumen.rulesAutofill ?? [],
    rulesVisibilitas: dokumen.rulesVisibilitas ?? [],
    actorId: null,
  }
}
