import { db } from './db.server'
import { eq, sql } from 'drizzle-orm'
import { formVersions, surveyEntries, surveys } from '@/lib/schema/schema'
import { parseFormDefinition } from '@/lib/form-builder/form-schema'
import { daftarFotoJawaban } from '@/lib/survey/foto-jawaban'
import { signedUrls } from '@/lib/server/storage.server'
import { ringkasAnggota } from '@/lib/laporan/anggota-submit'
import { opsiEnum } from '@/lib/service/form-builder/sumber-opsi'
import type { AnggotaRingkas } from '@/lib/laporan/anggota-submit'

function kondisiWilayahSubmit(kelurahan?: string) {
  return kelurahan
    ? sql`AND (
        EXISTS (SELECT 1 FROM warga_sudah_diperiksa scope_w WHERE scope_w.nik = s."wargaNik" AND replace(upper(btrim(scope_w."kelurahan")), '''', '') = replace(upper(btrim(${kelurahan})), '''', ''))
        OR (NOT EXISTS (SELECT 1 FROM warga_sudah_diperiksa scope_w WHERE scope_w.nik = s."wargaNik") AND EXISTS (
          SELECT 1 FROM users scope_u
          JOIN fasilitas_kesehatan scope_f ON scope_f.id = scope_u."fasKesId"
          JOIN wilayah_kerja scope_k ON scope_k.id = scope_f."wilayahKerjaId"
          WHERE scope_u.id = s."petugasId"
            AND replace(upper(btrim(scope_k.kelurahan)), '''', '') = replace(upper(btrim(${kelurahan})), '''', '')
        ))
      )`
    : sql``
}

export async function surveyDalamWilayah(surveyId: string, kelurahan: string) {
  const rows = await db.execute(sql`
    SELECT s.id FROM surveys s
    WHERE s.id = ${surveyId} ${kondisiWilayahSubmit(kelurahan)}
    LIMIT 1
  `)
  return rows.length > 0
}

// warga_sudah_diperiksa tidak menyimpan NIK KK; turunkan dari anggota record_legacy (butuh alias s = surveys).
const joinNikKk = sql`
        LEFT JOIN LATERAL (
            SELECT anggota->>'nik' AS "nik"
            FROM survey_entries e
            CROSS JOIN LATERAL jsonb_array_elements(
                CASE
                    WHEN jsonb_typeof(e.value->'anggota') = 'array'
                        THEN e.value->'anggota'
                    WHEN jsonb_typeof(e.value->'anggotaKeluarga') = 'array'
                        THEN e.value->'anggotaKeluarga'
                    ELSE '[]'::jsonb
                END
            ) anggota
            WHERE e."surveyId" = s.id
                AND e.value->>'id' = s.id::text
                AND length(anggota->>'nik') = 16
                AND (
                    anggota->>'hubKK' = 'Kepala Keluarga'
                    OR anggota->>'nama' = e.value->'info'->>'namaKK'
                )
            ORDER BY (anggota->>'hubKK' = 'Kepala Keluarga') DESC
            LIMIT 1
        ) kk ON TRUE
`

export interface BarisIsianForm {
  id: string
  tanggal: string
  nik: string | null
  ref: string | null
  nama: string
  nikKk: string | null
  kelurahan: string
  petugas: string
  formNama: string
  formKode: string | null
  formVersion: number
}

// Format tanggal lewat to_char karena driver postgres mengembalikan Date, sedangkan UI memakai string YYYY-MM-DD.
export async function querySurveysWithWarga(
  limit: number | null = 500,
  nik?: string,
  opsi?: {
    dari?: string
    sampai?: string
    formKode?: string
    kelurahan?: string
  },
): Promise<BarisIsianForm[]> {
  const filterNik = nik
    ? sql`AND (
        s."wargaNik" = ${nik}
        OR EXISTS (
          SELECT 1
          FROM survey_entries e
          JOIN form_versions fv ON fv.id = s."formVersionId"
          CROSS JOIN LATERAL jsonb_array_elements(fv.schema->'sections') section
          CROSS JOIN LATERAL jsonb_array_elements(section->'fields') field
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(e.value->'anggota') = 'array'
              THEN e.value->'anggota' ELSE '[]'::jsonb END
          ) anggota
          WHERE e."surveyId" = s.id
            AND field->>'id' = e."fieldId"::text
            AND field->>'name' = 'penyimpanan::record_legacy'
            AND anggota->>'nik' = ${nik}
        )
      )`
    : sql``
  const filterDari = opsi?.dari
    ? sql`AND s."tanggal" >= ${opsi.dari}::date`
    : sql``
  const filterSampai = opsi?.sampai
    ? sql`AND s."tanggal" <= ${opsi.sampai}::date`
    : sql``
  const filterFormKode = opsi?.formKode
    ? sql`AND f.kode = ${opsi.formKode}`
    : sql``
  const filterKelurahan = opsi?.kelurahan
    ? kondisiWilayahSubmit(opsi.kelurahan)
    : sql``
  const klausaLimit = limit && limit > 0 ? sql`LIMIT ${limit}` : sql``
  const rows = await db.execute(sql`
        SELECT
            s.id                                   AS "id",
            to_char(s."tanggal", 'YYYY-MM-DD')     AS "tanggal",
            s."wargaNik"                           AS "nik",
            w.public_id                            AS "ref",
            COALESCE(NULLIF(btrim(w."nama_kk"), ''), w."nama_art", '—') AS "nama",
            COALESCE(kk.nik, w."nik")              AS "nikKk",
            COALESCE(w."kelurahan", '—')           AS "kelurahan",
            COALESCE(u."nama", '—')                AS "petugas",
            f.nama                                 AS "formNama",
            f.kode                                 AS "formKode",
            fv.version                             AS "formVersion"
        FROM surveys s
        INNER JOIN form_versions fv ON fv.id = s."formVersionId"
        INNER JOIN forms f ON f.id = fv."formId"
        LEFT JOIN warga_sudah_diperiksa w ON w.nik = s."wargaNik"
        ${joinNikKk}
        LEFT JOIN users u ON u.id = s."petugasId"
        WHERE TRUE ${filterNik} ${filterFormKode} ${filterDari} ${filterSampai} ${filterKelurahan}
        ORDER BY s."tanggal" DESC
        ${klausaLimit}
    `)
  return rows as unknown as BarisIsianForm[]
}

export interface BarisRiwayatSubmit {
  id: string
  tanggal: string
  dibuat: string
  formNama: string
  formKode: string | null
  formVersion: number
  petugas: string
  nik: string | null
  nama: string
  nikKk: string | null
  kelurahan: string
  jumlahJawaban: number
}

// Drizzle mengetik jsonb sebagai unknown, yang ditolak cek serialisasi TanStack Start.
export type JsonNilai =
  string | number | boolean | null | JsonNilai[] | { [key: string]: JsonNilai }

export interface BarisJawabanSubmit {
  fieldId: string
  nama: string
  label: string
  tipe: string
  urutan: number
  value: JsonNilai
  opsi: Array<{ value: string; label: string | null }>
}

// Urutkan berdasarkan createdAt (bukan tanggal) agar submit backdate yang baru dikirim tetap tampil di atas.
export async function queryRiwayatSubmit(params: {
  limit?: number
  formId?: number | null
  kelurahan?: string
}): Promise<BarisRiwayatSubmit[]> {
  const limit = params.limit ?? 200
  const filterForm = params.formId ? sql`AND f.id = ${params.formId}` : sql``

  const rows = await db.execute(sql`
        SELECT
            s.id                                   AS "id",
            to_char(s."tanggal", 'YYYY-MM-DD')     AS "tanggal",
            to_char(s."createdAt", 'YYYY-MM-DD HH24:MI') AS "dibuat",
            f.nama                                 AS "formNama",
            f.kode                                 AS "formKode",
            fv.version                             AS "formVersion",
            COALESCE(u."nama", '—')                AS "petugas",
            s."wargaNik"                           AS "nik",
            COALESCE(NULLIF(btrim(w."nama_kk"), ''), w."nama_art", '—') AS "nama",
            COALESCE(kk.nik, w."nik")              AS "nikKk",
            COALESCE(w."kelurahan", '—')           AS "kelurahan",
            (SELECT COUNT(*)::int FROM survey_entries e WHERE e."surveyId" = s.id) AS "jumlahJawaban"
        FROM surveys s
        INNER JOIN form_versions fv ON fv.id = s."formVersionId"
        INNER JOIN forms f ON f.id = fv."formId"
        LEFT JOIN warga_sudah_diperiksa w ON w.nik = s."wargaNik"
        ${joinNikKk}
        LEFT JOIN users u ON u.id = s."petugasId"
        WHERE TRUE
        ${filterForm}
        ${kondisiWilayahSubmit(params.kelurahan)}
        ORDER BY s."createdAt" DESC
        LIMIT ${limit}
    `)
  return rows as unknown as BarisRiwayatSubmit[]
}

export async function queryJawabanSubmit(
  surveyId: string,
): Promise<BarisJawabanSubmit[]> {
  const [submission] = await db
    .select({ formVersionId: surveys.formVersionId })
    .from(surveys)
    .where(eq(surveys.id, surveyId))
    .limit(1)
  if (!submission) return []
  const [version] = await db
    .select({ schema: formVersions.schema })
    .from(formVersions)
    .where(eq(formVersions.id, submission.formVersionId))
    .limit(1)
  if (!version) return []
  const definition = parseFormDefinition(version.schema)
  const metadata = new Map(
    definition.sections.flatMap((section) =>
      section.fields.map((field) => [field.id, field] as const),
    ),
  )
  const jawaban = await db
    .select({
      fieldId: surveyEntries.fieldId,
      value: surveyEntries.value,
    })
    .from(surveyEntries)
    .where(eq(surveyEntries.surveyId, surveyId))

  if (jawaban.length === 0) return []

  const hasil: BarisJawabanSubmit[] = jawaban.flatMap((j) => {
    const field = metadata.get(j.fieldId)
    if (!field) return []
    const opsiStatis = field.options.map(({ value, label }) => ({
      value,
      label,
    }))
    const opsiFallback =
      opsiStatis.length === 0 &&
      (field.optionSourceType === 'enum' ||
        (field.optionSourceType === 'faskes' &&
          field.optionSourceKey === 'jenis'))
        ? (opsiEnum(field.optionSourceKey ?? '') ?? [])
        : opsiStatis
    return [
      {
        fieldId: field.id,
        nama: field.name,
        label: field.label,
        tipe: field.type,
        urutan: field.order,
        value: j.value as JsonNilai,
        opsi: opsiFallback,
      },
    ]
  })

  const paths = hasil.flatMap((a) =>
    a.tipe === 'image'
      ? daftarFotoJawaban(a.value).flatMap((f) => (f.path ? [f.path] : []))
      : [],
  )
  if (paths.length === 0) return hasil
  const urls = await signedUrls(paths)

  return hasil.map((a) => {
    if (a.tipe !== 'image') return a
    return {
      ...a,
      value: daftarFotoJawaban(a.value).map((f): JsonNilai => {
        const baris: Record<string, JsonNilai> = { name: f.name }
        if (f.path) baris.path = f.path
        if (f.path && urls[f.path]) baris.url = urls[f.path]!
        return baris
      }),
    }
  })
}

export async function queryRingkasanSubmit(
  surveyId: string,
): Promise<BarisIsianForm | null> {
  const rows = await db.execute(sql`
        SELECT
            s.id                                   AS "id",
            to_char(s."tanggal", 'YYYY-MM-DD')     AS "tanggal",
            s."wargaNik"                           AS "nik",
            w.public_id                            AS "ref",
            COALESCE(NULLIF(btrim(w."nama_kk"), ''), w."nama_art", '—') AS "nama",
            COALESCE(kk.nik, w."nik")              AS "nikKk",
            COALESCE(w."kelurahan", '—')           AS "kelurahan",
            COALESCE(u."nama", '—')                AS "petugas",
            f.nama                                 AS "formNama",
            f.kode                                 AS "formKode",
            fv.version                             AS "formVersion"
        FROM surveys s
        INNER JOIN form_versions fv ON fv.id = s."formVersionId"
        INNER JOIN forms f ON f.id = fv."formId"
        LEFT JOIN warga_sudah_diperiksa w ON w.nik = s."wargaNik"
        ${joinNikKk}
        LEFT JOIN users u ON u.id = s."petugasId"
        WHERE s.id = ${surveyId}
        LIMIT 1
    `)
  const baris = rows as unknown as BarisIsianForm[]
  return baris[0] ?? null
}

export async function queryAnggotaSubmit(
  surveyId: string,
): Promise<AnggotaRingkas[]> {
  const rows = await db.execute(sql`
        SELECT e.value AS "value"
        FROM survey_entries e
        INNER JOIN surveys s ON s.id = e."surveyId"
        INNER JOIN form_versions fv ON fv.id = s."formVersionId"
        CROSS JOIN LATERAL jsonb_array_elements(fv."schema"->'sections') section
        CROSS JOIN LATERAL jsonb_array_elements(section->'fields') field
        WHERE e."surveyId" = ${surveyId}
            AND field->>'id' = e."fieldId"::text
            AND field->>'name' = 'penyimpanan::record_legacy'
        LIMIT 1
    `)
  const payload = (rows[0] as { value?: unknown } | undefined)?.value
  return ringkasAnggota(payload)
}

export async function queryFormAdaSubmit(
  kelurahan?: string,
): Promise<Array<{ formId: number; nama: string; jumlahSubmit: number }>> {
  const rows = await db.execute(sql`
        SELECT f.id AS "formId", f.nama AS "nama", COUNT(s.id)::int AS "jumlahSubmit"
        FROM surveys s
        INNER JOIN form_versions fv ON fv.id = s."formVersionId"
        INNER JOIN forms f ON f.id = fv."formId"
        WHERE TRUE ${kondisiWilayahSubmit(kelurahan)}
        GROUP BY f.id, f.nama
        ORDER BY f.nama
    `)
  return rows as unknown as Array<{
    formId: number
    nama: string
    jumlahSubmit: number
  }>
}
