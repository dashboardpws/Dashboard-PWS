import { describe, expect, it } from 'vitest'
import { templateFromRows } from './template-from-rows'
import type {
  KunjunganRumahTemplateRows,
  TemplateQuestionRow,
  TemplateSectionRow,
} from './template-from-rows'
import {
  KUNJUNGAN_RUMAH_TEMPLATE_VERSION,
  createDefaultKunjunganRumahTemplates,
} from './kunjungan-rumah-templates'
import type { KunjunganRumahTemplates } from './kunjungan-rumah-templates'
import { SASARAN_KEYS } from './kunjungan-rumah-form'

const BUCKET_BY_SECTION: Record<string, string> = {
  'sasaran:identitas': 'identitas',
  'sasaran:kolom': 'kolom',
  'sasaran:bools': 'bools',
  'sasaran:baha': 'baha',
}

function questionRow(
  partial: Partial<TemplateQuestionRow> &
    Pick<TemplateQuestionRow, 'kode' | 'pertanyaan'>,
): TemplateQuestionRow {
  return {
    tipe: 'text',
    bucket: null,
    hint: null,
    wajib: false,
    urutan: 1,
    aktif: true,
    opsi: [],
    ...partial,
  }
}

function rowsFromTemplate(
  t: KunjunganRumahTemplates,
  opts?: { insertGroups?: boolean },
): KunjunganRumahTemplateRows {
  const questions: Record<string, TemplateQuestionRow[]> = {}
  const sections: TemplateSectionRow[] = []

  for (const section of t.sections) {
    sections.push({
      nama: section.name,
      label: section.label,
      description: section.description,
      urutan: section.order,
      aktif: section.active,
      sectionKind: section.kind,
      layoutGroups: section.layoutGroups,
    })
    questions[section.name] = section.fields.map((f, i) => ({
      kode: f.id,
      pertanyaan: f.label,
      tipe: f.kind,
      bucket: null,
      hint: f.hint ?? null,
      wajib: f.required,
      urutan: i + 1,
      aktif: f.active,
      opsi: f.options ?? [],
      placeholder: f.placeholder ?? null,
      layoutGroup: f.layoutGroup ?? null,
    }))
  }

  for (const key of SASARAN_KEYS) {
    sections.push({
      nama: key,
      label: t.sasaran[key].label,
      description: null,
      urutan: t.sasaranOrder,
      aktif: true,
      sectionKind: 'sasaran',
      layoutGroups: t.sasaran[key].layoutGroups,
    })
    const rows: TemplateQuestionRow[] = []
    let urutan = 0
    for (const f of t.sasaran[key].fields) {
      const bucket = BUCKET_BY_SECTION[f.section]!
      // Seeder menyisipkan baris `tipe: "group"` yang ikut menaikkan kolom `urutan` di DB.
      if (opts?.insertGroups && !rows.some((r) => r.bucket === bucket)) {
        rows.push(
          questionRow({
            kode: `__grup_${key}_${bucket}`,
            pertanyaan: 'Grup',
            tipe: 'group',
            bucket,
            urutan: ++urutan,
          }),
        )
      }
      rows.push({
        kode: f.id,
        pertanyaan: f.label,
        tipe: f.kind,
        bucket,
        hint: f.hint ?? null,
        wajib: f.required,
        urutan: ++urutan,
        aktif: f.active,
        opsi: f.options ?? [],
        placeholder: f.placeholder ?? null,
        layoutGroup: f.layoutGroup ?? null,
      })
    }
    questions[key] = rows
  }

  return {
    formVersionId: 'versi-uji',
    versiDefinisi: KUNJUNGAN_RUMAH_TEMPLATE_VERSION,
    sections,
    questions,
  }
}

describe('templateFromRows', () => {
  it('round-trip identik dengan template bawaan, termasuk saat ada baris grup', () => {
    const asli = createDefaultKunjunganRumahTemplates()
    expect(templateFromRows(rowsFromTemplate(asli))).toEqual(asli)
    expect(
      templateFromRows(rowsFromTemplate(asli, { insertGroups: true })),
    ).toEqual(asli)
  })

  it('merender section baru tanpa metadata sebagai form_generik tanpa mengganggu section bawaan', () => {
    const asli = createDefaultKunjunganRumahTemplates()
    const rows = rowsFromTemplate(asli)
    rows.questions['sectionEntah'] = [
      questionRow({ kode: 'x', pertanyaan: 'X' }),
    ]

    const hasil = templateFromRows(rows)
    const generik = hasil.sections.find((s) => s.name === 'sectionEntah')
    expect(generik).toMatchObject({
      name: 'sectionEntah',
      kind: 'form_generik',
      active: true,
    })
    expect(generik?.fields).toEqual([
      expect.objectContaining({
        id: 'x',
        section: 'sectionEntah',
        kind: 'text',
      }),
    ])
    expect(hasil.keluargaInfo).toEqual(asli.keluargaInfo)
  })

  it('mempertahankan metadata section generik dan kelompok layout-nya', () => {
    const rows = rowsFromTemplate(createDefaultKunjunganRumahTemplates())
    rows.sections!.push({
      nama: 'catatanTambahan',
      label: 'Catatan Tambahan',
      description: 'Bagian tambahan dari Form Builder.',
      urutan: 6,
      aktif: true,
      sectionKind: 'form_generik',
      layoutGroups: [{ key: 'kondisi', label: 'Kondisi Rumah', order: 0 }],
    })
    rows.questions['catatanTambahan'] = [
      questionRow({
        kode: 'catatan',
        pertanyaan: 'Catatan kader',
        wajib: true,
        placeholder: 'Tulis catatan…',
        layoutGroup: 'kondisi',
      }),
    ]

    const section = templateFromRows(rows).sections.find(
      (s) => s.name === 'catatanTambahan',
    )
    expect(section).toMatchObject({
      label: 'Catatan Tambahan',
      description: 'Bagian tambahan dari Form Builder.',
      kind: 'form_generik',
      order: 6,
      layoutGroups: [{ key: 'kondisi', label: 'Kondisi Rumah', order: 0 }],
    })
    expect(section?.fields[0]).toMatchObject({
      id: 'catatan',
      placeholder: 'Tulis catatan…',
      layoutGroup: 'kondisi',
      required: true,
    })
  })

  it('nama section bawaan tetap menang atas sectionKind yang salah', () => {
    const rows = rowsFromTemplate(createDefaultKunjunganRumahTemplates())
    rows.sections!.find((s) => s.nama === 'keluargaInfo')!.sectionKind =
      'form_generik'

    const hasil = templateFromRows(rows)
    expect(hasil.sections.find((s) => s.name === 'keluargaInfo')?.kind).toBe(
      'keluarga',
    )
  })

  it('mempertahankan section nonaktif tanpa membuang fieldnya', () => {
    const rows = rowsFromTemplate(createDefaultKunjunganRumahTemplates())
    rows.sections!.find((s) => s.nama === 'sanitasi')!.aktif = false

    const section = templateFromRows(rows).sections.find(
      (s) => s.name === 'sanitasi',
    )!
    expect(section.active).toBe(false)
    expect(section.fields.length).toBeGreaterThan(0)
  })

  it('menambal section hasil dan menyimpulkan sectionKind pada definisi DB lama', () => {
    const rows = rowsFromTemplate(createDefaultKunjunganRumahTemplates())
    delete rows.questions['hasil']
    rows.sections = rows.sections!.filter((s) => s.nama !== 'hasil')
    for (const section of rows.sections) section.sectionKind = null
    const urutan = new Map<string, number>([
      ['keluargaInfo', 0],
      ['anggota', 1],
      ['sanitasi', 2],
      ['masalah', 3],
    ])
    SASARAN_KEYS.forEach((key, index) => urutan.set(key, 5 + index * 2))
    for (const section of rows.sections) {
      const nilai = urutan.get(section.nama)
      if (nilai !== undefined) section.urutan = nilai
    }

    const hasil = templateFromRows(rows)
    expect(hasil.sections.find((s) => s.name === 'keluargaInfo')?.kind).toBe(
      'keluarga',
    )
    const sectionHasil = hasil.sections.find((s) => s.kind === 'hasil')!
    const sectionMasalah = hasil.sections.find((s) => s.kind === 'masalah')!
    expect(sectionHasil).toMatchObject({
      name: 'hasil',
      active: true,
      fields: [],
      order: sectionMasalah.order + 1,
    })
  })

  it('menolak baris sasaran dengan bucket yang tidak dikenal', () => {
    const rows = rowsFromTemplate(createDefaultKunjunganRumahTemplates())
    rows.questions['ibu-hamil']![0]!.bucket = 'entah'
    expect(() => templateFromRows(rows)).toThrow(/bucket tidak valid/)
  })

  it('menerima versiDefinisi yang lebih tinggi setelah publish ulang di Form Builder', () => {
    const asli = createDefaultKunjunganRumahTemplates()
    const rows = rowsFromTemplate(asli)
    rows.versiDefinisi = KUNJUNGAN_RUMAH_TEMPLATE_VERSION + 1
    expect(templateFromRows(rows)).toEqual(asli)
  })

  it('mengambil hasilOpsi dari field hasil dan mengosongkannya jika nonaktif', () => {
    const rows = rowsFromTemplate(createDefaultKunjunganRumahTemplates())
    rows.questions.hasil![0]!.opsi = ['Selesai', 'Kontrol', 'Rujuk']
    expect(templateFromRows(rows).hasilOpsi).toEqual([
      'Selesai',
      'Kontrol',
      'Rujuk',
    ])

    rows.questions.hasil![0]!.aktif = false
    const nonaktif = templateFromRows(rows)
    expect(nonaktif.hasilOpsi).toEqual([])
    expect(nonaktif.hasilWajib).toBe(false)
  })
})
