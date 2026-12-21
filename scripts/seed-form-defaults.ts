import { and, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/server/db.server'
import {
  formVersions,
  forms,
  surveyEntries,
  surveys,
} from '@/lib/schema/schema'
import type { FormDefinition } from '@/lib/form-builder/form-schema'
import {
  createDefaultKunjunganRumahTemplates,
  KUNJUNGAN_RUMAH_TEMPLATE_VERSION,
} from '../src/lib/kunjungan-rumah/template/kunjungan-rumah-templates.ts'
import type { KunjunganRumahTemplateField } from '../src/lib/kunjungan-rumah/template/kunjungan-rumah-templates.ts'
import { SASARAN_KEYS } from '../src/lib/kunjungan-rumah/template/kunjungan-rumah-form.ts'
import {
  namaFieldUnik,
  FORM_KUNJUNGAN_RUMAH,
} from '../src/lib/kunjungan-rumah/template/template-from-rows.ts'
import { JENIS_KEGIATAN, KODE_FORM_BAWAAN } from '@/lib/constants'

export const KODE_FORM = KODE_FORM_BAWAAN

const NAMA_FORM = {
  kegiatan: 'Form Kegiatan Pemberdayaan',
  kunjunganRumah: FORM_KUNJUNGAN_RUMAH,
} as const

type JenisFieldDb =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'time'
  | 'image'
  | 'file'
  | 'group'

interface BarisField {
  nama: string
  label: string
  tipe: JenisFieldDb
  wajib: boolean
  urutan: number
  bucket?: string | null
  optionSourceType: string | null
  optionSourceKey: string | null
  options: string[]
  jumlahKolom: number | null
  placeholder?: string | null
  layoutGroup?: string | null
}

interface BarisSection {
  nama: string
  label?: string
  urutan: number
  sectionKind?: string | null
  layoutGroups?: { key: string; label: string; order: number }[]
  fields: BarisField[]
}

export const FIELD_RECORD_LEGACY = 'record_legacy'

function sectionsKunjunganRumah(): BarisSection[] {
  const t = createDefaultKunjunganRumahTemplates()
  const sections: BarisSection[] = []

  const pushField = (
    list: BarisField[],
    f: KunjunganRumahTemplateField,
    sectionNama: string,
    bucket: string | null,
  ): void => {
    list.push({
      nama: namaFieldUnik(sectionNama, f.id),
      label: f.label,
      tipe: f.kind,
      wajib: f.required,
      urutan: f.order,
      bucket,
      optionSourceType: null,
      optionSourceKey: null,
      options: f.options ?? [],
      jumlahKolom: f.columns ?? null,
      placeholder: f.placeholder ?? null,
      layoutGroup: f.layoutGroup ?? null,
    })
  }

  let urutan = 0

  const pushSasaran = (): void => {
    for (const key of SASARAN_KEYS) {
      const def = t.sasaran[key]
      const list: BarisField[] = []
      for (const f of def.fields) {
        const bucket = f.section.startsWith('sasaran:')
          ? f.section.slice('sasaran:'.length)
          : null
        if (bucket === null) {
          throw new Error(
            `Field sasaran "${f.id}" tidak punya bucket yang bisa dibaca; section-nya "${f.section}".`,
          )
        }
        pushField(list, f, key, bucket)
      }
      sections.push({
        nama: key,
        label: def.label,
        urutan: urutan++,
        sectionKind: 'sasaran',
        layoutGroups: def.layoutGroups,
        fields: list,
      })
    }
  }

  const pushSection = (section: (typeof t.sections)[number]): void => {
    const list: BarisField[] = []
    for (const f of section.fields) pushField(list, f, section.name, null)
    sections.push({
      nama: section.name,
      label: section.label,
      urutan: urutan++,
      sectionKind: section.kind,
      layoutGroups: section.layoutGroups,
      fields: list,
    })
  }

  const sectionsTerurut = [...t.sections].sort((a, b) => a.order - b.order)
  for (const section of sectionsTerurut) {
    if (section.order < t.sasaranOrder) pushSection(section)
  }
  pushSasaran()
  for (const section of sectionsTerurut) {
    if (section.order >= t.sasaranOrder) pushSection(section)
  }

  // Field penyimpanan payload bukan pertanyaan UI; ditaruh terakhir agar tidak menggeser urutan field lain.
  sections.push({
    nama: 'penyimpanan',
    label: 'Penyimpanan',
    urutan: urutan++,
    sectionKind: 'penyimpanan',
    layoutGroups: [],
    fields: [
      {
        nama: namaFieldUnik('penyimpanan', FIELD_RECORD_LEGACY),
        label: 'Data kunjungan rumah (penyimpanan)',
        tipe: 'group',
        wajib: false,
        urutan: 0,
        optionSourceType: null,
        optionSourceKey: null,
        options: [],
        jumlahKolom: null,
      },
    ],
  })

  return sections
}

function sectionsKegiatan(): BarisSection[] {
  const field = (
    sectionNama: string,
    nama: string,
    label: string,
    tipe: JenisFieldDb,
    urutan: number,
    extra: Partial<BarisField> = {},
  ): BarisField => ({
    nama: namaFieldUnik(sectionNama, nama),
    label,
    tipe,
    wajib: false,
    urutan,
    optionSourceType: null,
    optionSourceKey: null,
    options: [],
    jumlahKolom: null,
    ...extra,
  })

  return [
    {
      nama: 'identitas',
      urutan: 0,
      fields: [
        field('identitas', 'nama', 'Nama kegiatan', 'text', 0, { wajib: true }),
        field('identitas', 'jenis', 'Jenis kegiatan', 'select', 1, {
          wajib: true,
          options: [...JENIS_KEGIATAN],
        }),
        field('identitas', 'tgl', 'Tanggal', 'date', 2, { wajib: true }),
        field('identitas', 'jam', 'Jam', 'time', 3),
        field('identitas', 'lokasi', 'Lokasi', 'text', 4, { wajib: true }),
        field('identitas', 'kel', 'Kelurahan', 'text', 5, { wajib: true }),
        field('identitas', 'petugas', 'Petugas', 'select', 6, {
          wajib: true,
          optionSourceType: 'users',
          optionSourceKey: 'petugas',
        }),
        field('identitas', 'target', 'Target', 'text', 7),
        field('identitas', 'posy', 'Posyandu', 'text', 8),
        field('identitas', 'deskripsi', 'Deskripsi', 'textarea', 9),
      ],
    },
    {
      nama: 'peserta',
      urutan: 1,
      fields: [
        field('peserta', 'peserta', 'Daftar peserta', 'group', 0, {
          jumlahKolom: 3,
        }),
        field('peserta', 'hadir', 'Jumlah hadir', 'number', 1),
        field('peserta', 'total', 'Jumlah peserta', 'number', 2),
      ],
    },
    {
      nama: 'dokumentasi',
      urutan: 2,
      fields: [field('dokumentasi', 'foto', 'Foto kegiatan', 'image', 0)],
    },
  ]
}

export interface LaporanSeed {
  kode: string
  status: 'dibuat' | 'diperbaiki' | 'dilewati'
  versi: number | null
}

async function adaDefinisiForm(formId: number): Promise<boolean> {
  const versions = await db
    .select({ schema: formVersions.schema })
    .from(formVersions)
    .where(eq(formVersions.formId, formId))
  return versions.some(
    (version) =>
      Array.isArray(version.schema.sections) &&
      version.schema.sections.length > 0,
  )
}

async function seedForm(params: {
  kode: string
  nama: string
  deskripsi: string
  subjekWargaWajib: boolean
  nomorVersi: number
  sections: BarisSection[]
}): Promise<LaporanSeed> {
  const [existing] = await db
    .select({ id: forms.id })
    .from(forms)
    .where(eq(forms.kode, params.kode))
    .limit(1)
  if (existing && (await adaDefinisiForm(existing.id))) {
    return { kode: params.kode, status: 'dilewati', versi: null }
  }

  return db.transaction(async (tx) => {
    const now = new Date()
    let formId: number
    if (existing) {
      formId = existing.id
    } else {
      const [form] = await tx
        .insert(forms)
        .values({
          nama: params.nama,
          kode: params.kode,
          deskripsi: params.deskripsi,
          subjekWargaWajib: params.subjekWargaWajib,
        })
        .returning()
      if (!form) throw new Error(`Gagal membuat form "${params.nama}"`)
      formId = form.id
    }

    let [versi] = await tx
      .select({
        id: formVersions.id,
        version: formVersions.version,
        status: formVersions.status,
      })
      .from(formVersions)
      .where(
        and(
          eq(formVersions.formId, formId),
          eq(formVersions.status, 'published'),
        ),
      )
      .orderBy(desc(formVersions.version))
      .limit(1)

    if (!versi) {
      // Pakai ulang baris bernomor `nomorVersi` bila sudah ada agar tidak menabrak unique (formId, version).
      const [terpakai] = await tx
        .select({
          id: formVersions.id,
          version: formVersions.version,
          status: formVersions.status,
        })
        .from(formVersions)
        .where(
          and(
            eq(formVersions.formId, formId),
            eq(formVersions.version, params.nomorVersi),
          ),
        )
        .limit(1)
      versi = terpakai
    }

    const legacyEntry =
      params.kode === KODE_FORM.kunjunganRumah && versi
        ? await tx
            .select({ fieldId: surveyEntries.fieldId })
            .from(surveyEntries)
            .innerJoin(surveys, eq(surveys.id, surveyEntries.surveyId))
            .where(
              and(
                eq(surveys.formVersionId, versi.id),
                sql`${surveyEntries.value} ? 'schemaVersion'`,
              ),
            )
            .limit(1)
        : []
    const legacyRecordId = legacyEntry[0]?.fieldId
    const schema: FormDefinition = {
      version: versi?.version ?? params.nomorVersi,
      sections: params.sections.map((section) => ({
        id: crypto.randomUUID(),
        name: section.nama,
        label: section.label ?? section.nama,
        description: null,
        order: section.urutan,
        active: true,
        sectionKind: section.sectionKind ?? null,
        layoutGroups: section.layoutGroups ?? [],
        visibilityRules: [],
        fields: section.fields.map((field) => ({
          id:
            field.nama === namaFieldUnik('penyimpanan', FIELD_RECORD_LEGACY) &&
            legacyRecordId
              ? legacyRecordId
              : crypto.randomUUID(),
          name: field.nama,
          label: field.label,
          type: field.tipe,
          required: field.wajib,
          active: true,
          order: field.urutan,
          description: null,
          placeholder: field.placeholder ?? null,
          columns: field.jumlahKolom,
          layoutGroup: field.layoutGroup ?? null,
          bucket: field.bucket ?? null,
          optionSourceType: field.optionSourceType,
          optionSourceKey: field.optionSourceKey,
          options: field.options.map((value, order) => ({
            id: crypto.randomUUID(),
            value,
            label: value,
            order,
            active: true,
          })),
          autofill: [],
          visibilityRules: [],
        })),
      })),
    }

    if (versi) {
      if (versi.status !== 'published') {
        await tx
          .update(formVersions)
          .set({ status: 'published', publishedAt: now })
          .where(eq(formVersions.id, versi.id))
      }
      await tx
        .update(formVersions)
        .set({ schema, updatedAt: now })
        .where(eq(formVersions.id, versi.id))
    } else {
      const [baru] = await tx
        .insert(formVersions)
        .values({
          formId,
          version: params.nomorVersi,
          status: 'published',
          publishedAt: now,
          schema,
        })
        .returning()
      if (!baru)
        throw new Error(`Gagal membuat versi untuk form "${params.nama}"`)
      versi = baru
    }

    return {
      kode: params.kode,
      status: existing ? 'diperbaiki' : 'dibuat',
      versi: versi.version,
    }
  })
}

export async function seedFormDefaults(): Promise<LaporanSeed[]> {
  // Berurutan agar tidak membuka dua transaksi bersamaan pada pool koneksi yang sama.
  return [
    await seedForm({
      kode: KODE_FORM.kegiatan,
      nama: NAMA_FORM.kegiatan,
      deskripsi:
        'Catatan kegiatan pemberdayaan. Tidak menunjuk warga per-submission; daftar peserta disimpan di field peserta.',
      subjekWargaWajib: false,
      nomorVersi: 1,
      sections: sectionsKegiatan(),
    }),
    await seedForm({
      kode: KODE_FORM.kunjunganRumah,
      nama: NAMA_FORM.kunjunganRumah,
      deskripsi:
        'Checklist kunjungan rumah. Setiap submission wajib menunjuk satu warga.',
      subjekWargaWajib: true,
      nomorVersi: KUNJUNGAN_RUMAH_TEMPLATE_VERSION,
      sections: sectionsKunjunganRumah(),
    }),
  ]
}
