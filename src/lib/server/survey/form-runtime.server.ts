import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/lib/server/db.server'
import {
  wargaSudahDiperiksaTable,
  formVersions,
  forms,
  surveys,
  surveyEntries,
} from '@/lib/schema/schema'
import {
  validasiNilaiField,
  validasiNilaiOpsiTerpilih,
  validasiNik,
} from '@/lib/service/form-builder/validasi'
import type {
  HasilValidasi,
  TipeField,
} from '@/lib/service/form-builder/validasi'
import { kolomGroupDefault } from '@/lib/form-builder/group-columns'
import type { GroupColumnDefinition } from '@/lib/form-builder/group-columns'
import { KesalahanValidasi } from '@/lib/server/form-builder/form-version.server'
import { resolveOpsiDinamis } from '@/lib/server/form-builder/option-source.server'
import {
  cariSumber,
  SUMBER_CARI_WARGA,
} from '@/lib/service/form-builder/sumber-opsi'
import type { KolomWarga } from '@/lib/service/form-builder/sumber-opsi'
import { catatAudit } from '@/lib/server/form-builder/audit.server'
import { pastikanPetugasValid } from '@/lib/server/petugas/user-registry.server'
import { parseFormDefinition } from '@/lib/form-builder/form-schema'
import { nilaiFotoUntukDb } from '@/lib/survey/foto-jawaban'
import { muatAturanForm } from '@/lib/server/form-builder/runtime-extend.server'
import type {
  RuleAutofill,
  RuleVisibilitas,
} from '@/lib/form-builder/engine/types'

type Db = typeof db
type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0]
type Executor = Db | DbTx

function pastikan(hasil: HasilValidasi): void {
  if (!hasil.ok) throw new KesalahanValidasi(hasil)
}

function tolak(
  kode: Extract<HasilValidasi, { ok: false }>['kode'],
  pesan: string,
): never {
  throw new KesalahanValidasi({ ok: false, kode, pesan })
}

export interface BarisFormulirTerisi {
  formId: number
  nama: string
  deskripsi: string | null
  kode: string | null
  subjekWargaWajib: boolean
  formVersionId: string
  version: number
  publishedAt: Date | null
  jumlahSection: number
  jumlahField: number
}

// Tanpa distinct karena terbitkanVersiForm() menjamin hanya satu versi published per form.
export async function daftarFormulirTerisi(): Promise<BarisFormulirTerisi[]> {
  const baris = await db
    .select({
      formId: forms.id,
      nama: forms.nama,
      deskripsi: forms.deskripsi,
      kode: forms.kode,
      subjekWargaWajib: forms.subjekWargaWajib,
      formVersionId: formVersions.id,
      version: formVersions.version,
      publishedAt: formVersions.publishedAt,
      schema: formVersions.schema,
    })
    .from(forms)
    .innerJoin(formVersions, eq(formVersions.formId, forms.id))
    .where(and(eq(formVersions.status, 'published'), eq(forms.aktif, true)))
    .orderBy(asc(forms.nama))

  if (baris.length === 0) return []

  return baris.map(({ schema, ...b }) => ({
    ...b,
    jumlahSection: schema.sections.filter((section) => section.active).length,
    jumlahField: schema.sections
      .filter((section) => section.active)
      .reduce(
        (total, section) =>
          total + section.fields.filter((field) => field.active).length,
        0,
      ),
  }))
}

export interface OpsiRuntime {
  value: string
  label: string | null
  urutan: number
  aktif: boolean
}

export interface OpsiDinamisRuntime {
  value: string
  label: string
}

export interface FieldRuntime {
  id: string
  nama: string
  label: string
  tipe: TipeField
  deskripsi: string | null
  placeholder: string | null
  wajib: boolean
  urutan: number
  jumlahKolom: number | null
  groupColumns: GroupColumnDefinition[]
  aktif: boolean
  opsi: OpsiRuntime[]
  opsiDinamis: OpsiDinamisRuntime[] | null
  sumberOpsiTidakDikenali: boolean
  sumberOpsiLabel: string | null
  cariWarga: KolomWarga | null
}

export interface SectionRuntime {
  id: string
  nama: string
  deskripsi: string | null
  urutan: number
  fields: FieldRuntime[]
}

export interface DefinisiRuntime {
  form: {
    id: number
    nama: string
    deskripsi: string | null
    subjekWargaWajib: boolean
  }
  version: {
    id: string
    version: number
    status: string
    publishedAt: Date | null
  }
  sections: SectionRuntime[]
  rulesAutofill?: RuleAutofill[]
  rulesVisibilitas?: RuleVisibilitas[]
}

function kolomCariWarga(
  optionSourceType: string | null,
  optionSourceKey: string | null,
): KolomWarga | null {
  if (optionSourceType !== SUMBER_CARI_WARGA) return null
  return cariSumber(optionSourceType, optionSourceKey)?.kolom ?? null
}

function kunciSumber(type: string | null, key: string | null): string {
  return `${type ?? ''}\u0000${key ?? ''}`
}

async function muatDefinisiRuntime(
  executor: Executor,
  formVersionId: string,
): Promise<DefinisiRuntime> {
  const versi = await executor
    .select({
      versionId: formVersions.id,
      version: formVersions.version,
      schema: formVersions.schema,
      status: formVersions.status,
      publishedAt: formVersions.publishedAt,
      formId: forms.id,
      nama: forms.nama,
      deskripsi: forms.deskripsi,
      subjekWargaWajib: forms.subjekWargaWajib,
      formAktif: forms.aktif,
    })
    .from(formVersions)
    .innerJoin(forms, eq(forms.id, formVersions.formId))
    .where(eq(formVersions.id, formVersionId))
    .limit(1)

  const baris = versi[0]
  if (!baris) {
    tolak('VERSI_TIDAK_ADA', 'Form versi tidak ditemukan.')
  }
  if (baris.status !== 'published') {
    tolak(
      'VERSI_TIDAK_ADA',
      'Form ini belum diterbitkan, jadi belum bisa diisi. Pilih form lain.',
    )
  }
  if (!baris.formAktif) {
    tolak(
      'VERSI_TIDAK_ADA',
      'Form ini sedang dinonaktifkan, jadi belum bisa diisi.',
    )
  }

  const definition = parseFormDefinition(baris.schema)
  const sections = definition.sections
    .filter((section) => section.active)
    .sort((a, b) => a.order - b.order)

  if (sections.length === 0) {
    return {
      form: {
        id: baris.formId,
        nama: baris.nama,
        deskripsi: baris.deskripsi,
        subjekWargaWajib: baris.subjekWargaWajib,
      },
      version: {
        id: baris.versionId,
        version: baris.version,
        status: baris.status,
        publishedAt: baris.publishedAt,
      },
      sections: [],
    }
  }

  const fields = sections.flatMap((section) =>
    section.fields
      .filter((field) => field.active)
      .sort((a, b) => a.order - b.order)
      .map((field) => ({
        id: field.id,
        sectionId: section.id,
        nama: field.name,
        label: field.label,
        tipe: field.type,
        optionSourceType: field.optionSourceType,
        optionSourceKey: field.optionSourceKey,
        deskripsi: field.description,
        placeholder: field.placeholder,
        wajib: field.required,
        urutan: field.order,
        jumlahKolom: field.columns,
        groupColumns:
          field.type === 'group'
            ? (field.groupColumns ?? kolomGroupDefault(field.columns ?? 1))
            : [],
        aktif: field.active,
        opsi: field.options.map((option) => ({
          value: option.value,
          label: option.label,
          urutan: option.order,
          aktif: option.active,
        })),
      })),
  )

  const fieldsBySection = new Map<string, typeof fields>()
  for (const field of fields) {
    const list = fieldsBySection.get(field.sectionId)
    if (list) list.push(field)
    else fieldsBySection.set(field.sectionId, [field])
  }

  if (fields.length === 0) {
    return {
      form: {
        id: baris.formId,
        nama: baris.nama,
        deskripsi: baris.deskripsi,
        subjekWargaWajib: baris.subjekWargaWajib,
      },
      version: {
        id: baris.versionId,
        version: baris.version,
        status: baris.status,
        publishedAt: baris.publishedAt,
      },
      sections: sections.map((s) => ({
        id: s.id,
        nama: s.name,
        deskripsi: s.description,
        urutan: s.order,
        fields: [],
      })),
    }
  }

  const opsiPerField = new Map<string, OpsiRuntime[]>()
  for (const field of fields) {
    opsiPerField.set(field.id, field.opsi)
  }

  const cacheOpsiDinamis = new Map<
    string,
    { opsi: OpsiDinamisRuntime[]; tidakDikenali: boolean; label: string | null }
  >()
  const opsiDinamisField = new Map<
    string,
    {
      opsi: OpsiDinamisRuntime[]
      tidakDikenali: boolean
      label: string | null
    }
  >()

  for (const field of fields) {
    if (!field.optionSourceType) continue
    const kunci = kunciSumber(field.optionSourceType, field.optionSourceKey)
    let hasil = cacheOpsiDinamis.get(kunci)
    if (!hasil) {
      const resolved = await resolveOpsiDinamis({
        optionSourceType: field.optionSourceType,
        optionSourceKey: field.optionSourceKey,
        fieldId: field.id,
        options: field.opsi,
      })
      hasil = {
        opsi: resolved.opsi,
        tidakDikenali: resolved.sumberTidakDikenali,
        label: resolved.label,
      }
      cacheOpsiDinamis.set(kunci, hasil)
    }
    opsiDinamisField.set(field.id, hasil)
  }

  // Selesaikan opsi dinamis untuk sub-field di dalam Group dengan cache sumber yang sama.
  const opsiDinamisKolomGroup = new Map<string, OpsiDinamisRuntime[] | null>()
  for (const field of fields) {
    if (field.tipe !== 'group') continue
    for (const col of field.groupColumns) {
      if (!col.optionSourceType) continue
      const kunci = kunciSumber(
        col.optionSourceType,
        col.optionSourceKey ?? null,
      )
      let hasil = cacheOpsiDinamis.get(kunci)
      if (!hasil) {
        const resolved = await resolveOpsiDinamis({
          optionSourceType: col.optionSourceType,
          optionSourceKey: col.optionSourceKey ?? null,
          fieldId: `${field.id}:${col.key}`,
          options: [],
        })
        hasil = {
          opsi: resolved.opsi,
          tidakDikenali: resolved.sumberTidakDikenali,
          label: resolved.label,
        }
        cacheOpsiDinamis.set(kunci, hasil)
      }
      opsiDinamisKolomGroup.set(`${field.id}:${col.key}`, hasil.opsi)
    }
  }

  return {
    form: {
      id: baris.formId,
      nama: baris.nama,
      deskripsi: baris.deskripsi,
      subjekWargaWajib: baris.subjekWargaWajib,
    },
    version: {
      id: baris.versionId,
      version: baris.version,
      status: baris.status,
      publishedAt: baris.publishedAt,
    },
    sections: sections.map((section) => ({
      id: section.id,
      nama: section.name,
      deskripsi: section.description,
      urutan: section.order,
      fields: (fieldsBySection.get(section.id) ?? []).map((field) => {
        const dinamis = opsiDinamisField.get(field.id) ?? null
        const groupColumns =
          field.tipe === 'group'
            ? field.groupColumns.map((col) => {
                const resolved = opsiDinamisKolomGroup.get(
                  `${field.id}:${col.key}`,
                )
                return resolved !== undefined
                  ? { ...col, opsiDinamis: resolved }
                  : col
              })
            : field.groupColumns
        return {
          id: field.id,
          nama: field.nama,
          label: field.label,
          tipe: field.tipe,
          deskripsi: field.deskripsi,
          placeholder: field.placeholder,
          wajib: field.wajib,
          urutan: field.urutan,
          jumlahKolom: field.jumlahKolom,
          groupColumns,
          aktif: field.aktif,
          cariWarga: kolomCariWarga(
            field.optionSourceType,
            field.optionSourceKey,
          ),
          opsi: opsiPerField.get(field.id) ?? [],
          opsiDinamis: dinamis ? dinamis.opsi : null,
          sumberOpsiTidakDikenali: dinamis ? dinamis.tidakDikenali : false,
          sumberOpsiLabel: dinamis ? dinamis.label : null,
        }
      }),
    })),
  }
}

export async function ambilFormulirUntukIsi(
  formVersionId: string,
): Promise<DefinisiRuntime> {
  const definisi = await muatDefinisiRuntime(db, formVersionId)
  const aturan = await muatAturanForm(formVersionId)
  return {
    ...definisi,
    rulesAutofill: aturan.autofill,
    rulesVisibilitas: aturan.visibilitas,
  }
}

export interface JawabanFormulir {
  fieldId: string
  value: unknown
}

export interface SimpanFormulirInput {
  formVersionId: string
  petugasId: string
  wargaNik?: string | null
  tanggal: string
  jawaban: readonly JawabanFormulir[]
  actorId?: string | null
}

export interface HasilSimpanFormulir {
  surveyId: string
  jumlahJawaban: number
}

function nilaiKosong(nilai: unknown): boolean {
  if (nilai === null || nilai === undefined) return true
  if (typeof nilai === 'string') return nilai.trim() === ''
  if (Array.isArray(nilai)) return nilai.length === 0
  return false
}

function opsiSah(field: FieldRuntime): { value: string; aktif: boolean }[] {
  if (field.opsiDinamis !== null) {
    return field.opsiDinamis.map((o) => ({ value: o.value, aktif: true }))
  }
  return field.opsi
}

const MAKS_LABEL_DISEBUTKAN = 8

function sebutkan(list: readonly string[]): string {
  const bagian = list.slice(0, MAKS_LABEL_DISEBUTKAN).join(', ')
  const sisa = list.length - MAKS_LABEL_DISEBUTKAN
  return sisa > 0 ? `${bagian}, dan ${sisa} lainnya` : bagian
}

export async function simpanFormulir(
  input: SimpanFormulirInput,
): Promise<HasilSimpanFormulir> {
  const { formVersionId, petugasId, actorId, jawaban } = input

  const definisi = await muatDefinisiRuntime(db, formVersionId)

  let petugas: { id: string; nama: string }
  try {
    petugas = await pastikanPetugasValid(petugasId)
  } catch (err) {
    tolak(
      'NILAI_TIDAK_COCOK',
      err instanceof Error ? err.message : 'Petugas yang dipilih tidak valid.',
    )
  }

  const tanggal = input.tanggal.trim()
  const cekTanggal = validasiNilaiField({ tipe: 'date', value: tanggal })
  if (!cekTanggal.ok) {
    tolak(
      'NILAI_TIDAK_COCOK',
      'Tanggal isian harus ditulis YYYY-MM-DD dan berupa tanggal yang sah.',
    )
  }

  const petaField = new Map<string, FieldRuntime>()
  for (const section of definisi.sections) {
    for (const field of section.fields) petaField.set(field.id, field)
  }

  const nilaiTerkirim = new Map<string, unknown>()
  const takDikenal: string[] = []
  const dobel: string[] = []

  for (const item of jawaban) {
    const field = petaField.get(item.fieldId)
    if (!field) {
      takDikenal.push(item.fieldId)
      continue
    }
    if (nilaiTerkirim.has(item.fieldId)) {
      dobel.push(field.label)
      continue
    }
    nilaiTerkirim.set(item.fieldId, item.value)
  }

  if (takDikenal.length > 0) {
    tolak(
      'FIELD_TIDAK_ADA',
      `${takDikenal.length} jawaban diisi untuk field yang tidak ada di form versi ini. ` +
        'Muat ulang halaman form lalu isian ulang.',
    )
  }
  if (dobel.length > 0) {
    tolak(
      'NILAI_TIDAK_COCOK',
      `Field berikut diisi lebih dari sekali: ${sebutkan(dobel)}. ` +
        'Hapus jawaban ganda lalu kirim ulang.',
    )
  }

  const nikDiminta = (input.wargaNik ?? '').trim()
  if (definisi.form.subjekWargaWajib) {
    if (nikDiminta === '') {
      tolak(
        'NIK_TIDAK_VALID',
        'Form ini wajib menunjuk satu warga. Pilih warga terlebih dahulu.',
      )
    }
    pastikan(validasiNik(nikDiminta))
    const [warga] = await db
      .select({ nik: wargaSudahDiperiksaTable.nik })
      .from(wargaSudahDiperiksaTable)
      .where(eq(wargaSudahDiperiksaTable.nik, nikDiminta))
      .limit(1)
    if (!warga) {
      tolak(
        'NIK_TIDAK_VALID',
        `Warga dengan NIK ${nikDiminta} tidak ditemukan di data warga.`,
      )
    }
  } else if (nikDiminta !== '') {
    tolak(
      'NIK_TIDAK_VALID',
      'Form ini tidak punya warga tetap per isian, jadi NIK warga tidak boleh diisi.',
    )
  }
  const wargaNik = definisi.form.subjekWargaWajib ? nikDiminta : null

  const jawabanTersimpan: JawabanFormulir[] = []
  const belumTerisi: string[] = []

  for (const field of petaField.values()) {
    const value = nilaiTerkirim.get(field.id)
    if (field.wajib && nilaiKosong(value)) {
      belumTerisi.push(field.label)
      continue
    }
    if (!nilaiTerkirim.has(field.id)) continue

    jawabanTersimpan.push({ fieldId: field.id, value })
  }

  if (belumTerisi.length > 0) {
    tolak(
      'NILAI_TIDAK_COCOK',
      `Field wajib belum diisi: ${sebutkan(belumTerisi)}.`,
    )
  }

  for (const item of jawabanTersimpan) {
    const field = petaField.get(item.fieldId)
    if (!field) continue

    if (field.tipe === 'file' && !nilaiKosong(item.value)) {
      tolak(
        'NILAI_TIDAK_COCOK',
        `Field "${field.label}" (file) belum didukung. Isian form ini belum bisa menyertakan berkas.`,
      )
    }

    const opsi = opsiSah(field)
    const bentuk = validasiNilaiField({
      tipe: field.tipe,
      value: item.value,
      opsi,
      groupColumns: field.groupColumns,
    })
    if (!bentuk.ok) {
      tolak(bentuk.kode, `Field "${field.label}": ${bentuk.pesan}`)
    }
    const pilihan = validasiNilaiOpsiTerpilih({
      tipe: field.tipe,
      nilai: item.value,
      opsi,
    })
    if (!pilihan.ok) {
      tolak(pilihan.kode, `Field "${field.label}": ${pilihan.pesan}`)
    }
  }

  const surveyId = crypto.randomUUID()
  const now = new Date()

  await db.transaction(async (tx) => {
    await tx.insert(surveys).values({
      id: surveyId,
      formVersionId,
      wargaNik,
      petugasId: petugas.id,
      tanggal,
      createdAt: now,
      updatedAt: now,
    })

    if (jawabanTersimpan.length > 0) {
      await tx.insert(surveyEntries).values(
        jawabanTersimpan.map((item) => ({
          surveyId,
          fieldId: item.fieldId,
          // Strip dataUrl/url bila klien mengirim ulang saat retry agar tidak masuk jsonb.
          value:
            petaField.get(item.fieldId)?.tipe === 'image'
              ? nilaiFotoUntukDb(item.value)
              : item.value,
          createdAt: now,
          updatedAt: now,
        })),
      )
    }
  })

  await catatAudit({
    userId: actorId ?? petugas.id,
    aksi: 'create',
    entitas: 'surveys',
    entitasId: surveyId,
    nik: wargaNik ?? undefined,
    sesudah: {
      formVersionId,
      jumlahJawaban: jawabanTersimpan.length,
      petugasId: petugas.id,
      tanggal,
    },
  })

  return { surveyId, jumlahJawaban: jawabanTersimpan.length }
}
