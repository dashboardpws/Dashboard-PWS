import type {
  AnggotaKeluarga,
  KeluargaInfo,
  Sanitasi,
} from '@/lib/kunjungan-rumah/models'
import { sanitizeRecord } from '@/lib/kunjungan-rumah/types'
import type {
  BarisWarga,
  SasaranSuggestion,
} from '@/lib/kunjungan-rumah/sasaran/warga-row'
import type { JsonRecord } from './kunjungan-rumah.server'
import type { SQL, SQLWrapper } from 'drizzle-orm'
import {
  barisDataWargaDariForm,
  keAgama,
  keHubunganKeluarga,
  keJenisKelamin,
  kePendidikan,
  kePekerjaan,
  keStatusKawin,
} from '@/lib/kunjungan-rumah/sasaran/warga-row'
import { wargaSudahDiperiksaTable } from '@/lib/schema/schema'
import {
  wargaSasaranImportTable,
  riwayatKsImport,
} from '@/lib/schema/data-import'
import { refSasaranValid } from '@/lib/sasaran/ref'
import { db } from './db.server'
import { and, asc, eq, getColumns, ilike, inArray, or, sql } from 'drizzle-orm'
import { isValidNik } from '@/lib/utils'
import { buildPenilaianMapFromSubmission } from '@/lib/kunjungan-rumah/penilaian-riwayat'
import type { PenilaianRiwayat } from '@/lib/kunjungan-rumah/penilaian-riwayat'
import { SASARAN_DEF_BY_KEY } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-form'
import type { SasaranKey } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-form'

const KOLOM_SASARAN_IMPORT = {
  rawId: wargaSasaranImportTable.rawId,
  jumlahArt: wargaSasaranImportTable.jumlahArt,
  nik: wargaSasaranImportTable.nik,
  namaArt: wargaSasaranImportTable.namaArt,
  namaKk: wargaSasaranImportTable.namaKk,
  hubunganKeluarga: wargaSasaranImportTable.hubunganKeluarga,
  tglLahir: wargaSasaranImportTable.tglLahir,
  jenisKelamin: wargaSasaranImportTable.jenisKelamin,
  statusKawin: wargaSasaranImportTable.statusKawin,
  agama: wargaSasaranImportTable.agama,
  pendidikan: wargaSasaranImportTable.pendidikan,
  pekerjaan: wargaSasaranImportTable.pekerjaan,
  alamat: wargaSasaranImportTable.alamat,
  rt: wargaSasaranImportTable.rt,
  rw: wargaSasaranImportTable.rw,
  kecamatan: wargaSasaranImportTable.kecamatan,
  kelurahan: wargaSasaranImportTable.kelurahan,
  kabKota: wargaSasaranImportTable.kabKota,
  provinsi: wargaSasaranImportTable.provinsi,
}

const KOLOM_SASARAN_WARGA = {
  rawId: wargaSudahDiperiksaTable.nik,
  nik: wargaSudahDiperiksaTable.nik,
  namaArt: wargaSudahDiperiksaTable.nama_art,
  namaKk: wargaSudahDiperiksaTable.nama_kk,
  hubunganKeluarga: wargaSudahDiperiksaTable.hubungan_keluarga,
  tglLahir: wargaSudahDiperiksaTable.tgl_lahir,
  jenisKelamin: wargaSudahDiperiksaTable.jenis_kelamin,
  statusKawin: wargaSudahDiperiksaTable.status_kawin,
  agama: wargaSudahDiperiksaTable.agama,
  pendidikan: wargaSudahDiperiksaTable.pendidikan,
  pekerjaan: wargaSudahDiperiksaTable.pekerjaan,
  alamat: wargaSudahDiperiksaTable.alamat,
  rt: wargaSudahDiperiksaTable.rt,
  rw: wargaSudahDiperiksaTable.rw,
  kecamatan: wargaSudahDiperiksaTable.kecamatan,
  kelurahan: wargaSudahDiperiksaTable.kelurahan,
  kabKota: wargaSudahDiperiksaTable.kota,
}

type BarisImportSasaran = {
  rawId?: unknown
  jumlahArt?: unknown
  nik?: unknown
  namaArt?: unknown
  namaKk?: unknown
  hubunganKeluarga?: unknown
  tglLahir?: unknown
  jenisKelamin?: unknown
  statusKawin?: unknown
  agama?: unknown
  pendidikan?: unknown
  pekerjaan?: unknown
  alamat?: unknown
  rt?: unknown
  rw?: unknown
  kecamatan?: unknown
  kelurahan?: unknown
  kabKota?: unknown
  provinsi?: unknown
}

function normalkanSasaran(row: BarisImportSasaran): SasaranSuggestion {
  // rt/rw di warga_sasaran_import bertipe smallint (number), bukan string.
  const s = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v)
      ? String(v)
      : typeof v === 'string' && v.trim()
        ? v.trim()
        : null
  const jumlahArt =
    typeof row.jumlahArt === 'number' && Number.isFinite(row.jumlahArt)
      ? row.jumlahArt
      : // Driver PostgreSQL bisa mengirim smallint sebagai string.
        typeof row.jumlahArt === 'string' && row.jumlahArt.trim()
        ? Number(row.jumlahArt)
        : null
  return {
    rawId: s(row.rawId) ?? '',
    jumlahArt:
      jumlahArt !== null && Number.isFinite(jumlahArt) && jumlahArt > 0
        ? jumlahArt
        : null,
    nik: s(row.nik) ?? '',
    namaArt: s(row.namaArt) ?? '',
    namaKk: s(row.namaKk) ?? '',
    hubunganKeluarga: keHubunganKeluarga(s(row.hubunganKeluarga)),
    tglLahir: s(row.tglLahir),
    jenisKelamin: keJenisKelamin(s(row.jenisKelamin)),
    statusKawin: keStatusKawin(s(row.statusKawin)),
    agama: keAgama(s(row.agama)),
    pendidikan: kePendidikan(s(row.pendidikan)),
    pekerjaan: kePekerjaan(s(row.pekerjaan)),
    alamat: s(row.alamat),
    rt: s(row.rt),
    rw: s(row.rw),
    kecamatan: s(row.kecamatan),
    kelurahan: s(row.kelurahan),
    kabKota: s(row.kabKota),
    provinsi: s(row.provinsi),
  }
}

export async function querySasaranWarga(
  q: string,
  kelurahan?: string,
): Promise<SasaranSuggestion[]> {
  const cari = q.trim()
  if (cari.length < 3) return []
  const pola = `%${cari}%`
  const [barisWarga, barisImport] = await Promise.all([
    db
      .select(KOLOM_SASARAN_WARGA)
      .from(wargaSudahDiperiksaTable)
      .where(
        and(
          or(
            ilike(wargaSudahDiperiksaTable.nik, pola),
            ilike(wargaSudahDiperiksaTable.nama_art, pola),
            ilike(wargaSudahDiperiksaTable.nama_kk, pola),
          ),
          kelurahan
            ? sql`replace(upper(btrim(${wargaSudahDiperiksaTable.kelurahan})), '''', '') = replace(upper(btrim(${kelurahan})), '''', '')`
            : undefined,
        ),
      )
      .orderBy(asc(wargaSudahDiperiksaTable.nik))
      .limit(30),
    db
      .select(KOLOM_SASARAN_IMPORT)
      .from(wargaSasaranImportTable)
      .where(
        and(
          or(
            ilike(wargaSasaranImportTable.nik, pola),
            ilike(wargaSasaranImportTable.namaArt, pola),
            ilike(wargaSasaranImportTable.namaKk, pola),
          ),
          kelurahan
            ? sql`replace(upper(btrim(${wargaSasaranImportTable.kelurahan})), '''', '') = replace(upper(btrim(${kelurahan})), '''', '')`
            : undefined,
        ),
      )
      .orderBy(asc(wargaSasaranImportTable.rawId))
      .limit(30),
  ])
  const warga = barisWarga.map(normalkanSasaran)

  const nikWarga = new Set(
    warga.map((r) => r.nik).filter((n) => n.length === 16),
  )
  const importSisa = barisImport
    .map(normalkanSasaran)
    .filter((r) => !r.nik || r.nik.length !== 16 || !nikWarga.has(r.nik))

  const hasil = [...warga, ...importSisa].slice(0, 30)
  return hasil.sort((a, b) => {
    const aTepat = a.nik === cari ? 0 : 1
    const bTepat = b.nik === cari ? 0 : 1
    return aTepat - bTepat || a.rawId.localeCompare(b.rawId)
  })
}

// Cocokkan lewat nama_kk saja karena alamat tidak konsisten dan jumlah_art bisa tak lengkap.
export async function queryAnggotaKeluarga(kunci: {
  namaKk: string
  nik: string
  kelurahan?: string | null
  kecamatan?: string | null
  rt?: string | null
  rw?: string | null
}): Promise<SasaranSuggestion[]> {
  const namaKk = kunci.namaKk.trim()
  const nik = kunci.nik.trim()
  if (!namaKk && !nik) return []

  // `btrim` karena data import sering menyimpan spasi di ujung nama/NIK.
  const syarat = (kolomNamaKk: SQLWrapper, kolomNik: SQLWrapper) =>
    namaKk
      ? ilike(sql`btrim(${kolomNamaKk})`, namaKk)
      : eq(sql`btrim(${kolomNik})`, nik)

  const [barisWarga, barisImport] = await Promise.all([
    db
      .select(KOLOM_SASARAN_WARGA)
      .from(wargaSudahDiperiksaTable)
      .where(
        syarat(wargaSudahDiperiksaTable.nama_kk, wargaSudahDiperiksaTable.nik),
      ),
    db
      .select(KOLOM_SASARAN_IMPORT)
      .from(wargaSasaranImportTable)
      .where(
        syarat(wargaSasaranImportTable.namaKk, wargaSasaranImportTable.nik),
      ),
  ])
  const cocokWilayah = (row: SasaranSuggestion) => {
    const cocok = (
      a: string | null | undefined,
      b: string | null | undefined,
    ) => {
      const kiri = a?.trim().toLocaleLowerCase('id-ID') ?? ''
      const kanan = b?.trim().toLocaleLowerCase('id-ID') ?? ''
      return !kiri || !kanan || kiri === kanan
    }
    return (
      cocok(row.kelurahan, kunci.kelurahan) &&
      cocok(row.kecamatan, kunci.kecamatan) &&
      cocok(row.rt, kunci.rt) &&
      cocok(row.rw, kunci.rw)
    )
  }
  const warga = barisWarga.map(normalkanSasaran).filter(cocokWilayah)
  const nikWarga = new Set(
    warga.map((r) => r.nik).filter((n) => n.length === 16),
  )
  const importSisa = barisImport
    .map(normalkanSasaran)
    .filter(cocokWilayah)
    .filter((r) => !r.nik || r.nik.length !== 16 || !nikWarga.has(r.nik))

  const semua = [...warga, ...importSisa]
  const terlihat = new Set<string>()
  const unik = semua.filter((r) => {
    const kunciBaris = r.nik || `${r.namaArt}|${r.namaKk}`
    if (terlihat.has(kunciBaris)) return false
    terlihat.add(kunciBaris)
    return true
  })

  const terurut = unik.sort((a, b) => {
    const aKepala = a.namaKk && a.namaArt === a.namaKk ? 0 : 1
    const bKepala = b.namaKk && b.namaArt === b.namaKk ? 0 : 1
    return aKepala - bKepala || a.namaArt.localeCompare(b.namaArt)
  })

  const terbaru = await anggotaSubmissionTerbaru(kunci)
  // Daftar dari kunjungan terbaru mewakili kondisi keluarga saat itu; menggabungkannya
  // dengan semua baris lama bisa menghidupkan kembali anggota yang sudah tidak serumah.
  if (terbaru !== null)
    return terbaru.sort((a, b) => {
      const aKepala = a.namaKk && a.namaArt === a.namaKk ? 0 : 1
      const bKepala = b.namaKk && b.namaArt === b.namaKk ? 0 : 1
      return aKepala - bKepala || a.namaArt.localeCompare(b.namaArt)
    })
  return terurut
}

async function importUntukNik(nik: string): Promise<SasaranSuggestion | null> {
  const [row] = await db
    .select(KOLOM_SASARAN_IMPORT)
    .from(wargaSasaranImportTable)
    .where(eq(wargaSasaranImportTable.nik, nik))
    .limit(1)
  return row ? normalkanSasaran(row) : null
}

async function saranDasarUntukNik(
  nik: string,
): Promise<SasaranSuggestion | null> {
  const [[row], imported] = await Promise.all([
    db
      .select(KOLOM_SASARAN_WARGA)
      .from(wargaSudahDiperiksaTable)
      .where(eq(wargaSudahDiperiksaTable.nik, nik))
      .limit(1),
    importUntukNik(nik),
  ])
  const utama = row ? normalkanSasaran(row) : null
  if (!utama) return imported
  if (!imported) return utama
  const hasil = { ...imported, ...utama, jumlahArt: imported.jumlahArt }
  for (const key of Object.keys(hasil) as Array<keyof SasaranSuggestion>) {
    const nilai = hasil[key]
    if ((nilai === null || nilai === '') && imported[key] != null)
      Object.assign(hasil, { [key]: imported[key] })
  }
  return hasil
}

async function payloadSubmissionTerbaru(kunci: {
  nik?: string
  namaKk?: string
  kelurahan?: string | null
  kecamatan?: string | null
  rt?: string | null
  rw?: string | null
}): Promise<{
  payload: Record<string, unknown>
  tanggal: string | null
  petugas: string | null
} | null> {
  const nik = kunci.nik?.trim() ?? ''
  const rows = await db.execute(sql`
    SELECT
      e.value,
      to_char(s."tanggal", 'YYYY-MM-DD') AS tanggal,
      u.nama AS petugas
    FROM surveys s
    JOIN survey_entries e ON e."surveyId" = s.id
    JOIN form_versions fv ON fv.id = s."formVersionId"
    LEFT JOIN users u ON u.id = s."petugasId"
    CROSS JOIN LATERAL jsonb_array_elements(fv."schema"->'sections') section
    CROSS JOIN LATERAL jsonb_array_elements(section->'fields') field
    WHERE field->>'id' = e."fieldId"::text
      AND field->>'name' = 'penyimpanan::record_legacy'
      AND (
        (
          ${nik} <> ''
          AND (
            s."wargaNik" = ${nik}
            OR EXISTS (
              SELECT 1
              FROM jsonb_array_elements(
                CASE
                  WHEN jsonb_typeof(e.value->'anggota') = 'array'
                    THEN e.value->'anggota'
                  WHEN jsonb_typeof(e.value->'anggotaKeluarga') = 'array'
                    THEN e.value->'anggotaKeluarga'
                  ELSE '[]'::jsonb
                END
              ) anggota
              WHERE anggota->>'nik' = ${nik}
            )
          )
        )
        OR (
          ${nik} = ''
          AND e.value->'info'->>'namaKK' = ${kunci.namaKk ?? ''}
          AND NULLIF(e.value->'info'->>'kelurahan', '') IS NOT DISTINCT FROM NULLIF(${kunci.kelurahan ?? null}, '')
          AND NULLIF(e.value->'info'->>'kecamatan', '') IS NOT DISTINCT FROM NULLIF(${kunci.kecamatan ?? null}, '')
          AND NULLIF(e.value->'info'->>'rt', '') IS NOT DISTINCT FROM NULLIF(${kunci.rt ?? null}, '')
          AND NULLIF(e.value->'info'->>'rw', '') IS NOT DISTINCT FROM NULLIF(${kunci.rw ?? null}, '')
        )
      )
    ORDER BY e."createdAt" DESC
    LIMIT 1
  `)
  const row = rows[0] as
    { value?: unknown; tanggal?: unknown; petugas?: unknown } | undefined
  const payload = row?.value
  if (!payload || typeof payload !== 'object' || Array.isArray(payload))
    return null
  return {
    payload: payload as Record<string, unknown>,
    tanggal: typeof row.tanggal === 'string' ? row.tanggal : null,
    petugas: typeof row.petugas === 'string' ? row.petugas : null,
  }
}

export async function queryRiwayatKRTerbaru(
  kunci: Parameters<typeof payloadSubmissionTerbaru>[0],
): Promise<{
  penilaian: Record<string, PenilaianRiwayat[]>
  sanitasi: Sanitasi | null
  tanggal: string | null
  petugas: string | null
}> {
  const kosong = { penilaian: {}, sanitasi: null, tanggal: null, petugas: null }
  if (!isValidNik(kunci.nik ?? '') && !kunci.namaKk?.trim()) return kosong
  const hasil = await payloadSubmissionTerbaru(kunci)
  if (!hasil) return kosong
  return {
    penilaian: buildPenilaianMapFromSubmission(hasil.payload),
    sanitasi: sanitizeRecord(hasil.payload)?.sanitasi ?? null,
    tanggal: hasil.tanggal,
    petugas: hasil.petugas,
  }
}

async function anggotaSubmissionTerbaru(
  kunci: Parameters<typeof payloadSubmissionTerbaru>[0],
): Promise<SasaranSuggestion[] | null> {
  const hasil = await payloadSubmissionTerbaru(kunci)
  if (!hasil) return null
  const rec = hasil.payload
  const info = (rec.info ?? {}) as Record<string, unknown>
  const anggota = Array.isArray(rec.anggota)
    ? rec.anggota
    : Array.isArray(rec.anggotaKeluarga)
      ? rec.anggotaKeluarga
      : null
  if (!anggota) return null
  return anggota.flatMap((item): SasaranSuggestion[] => {
    if (!item || typeof item !== 'object') return []
    const a = item as Record<string, unknown>
    const nikAnggota = typeof a.nik === 'string' ? a.nik.trim() : ''
    if (!nikAnggota && !(typeof a.nama === 'string' && a.nama.trim())) return []
    return [
      normalkanSasaran({
        rawId: nikAnggota,
        nik: nikAnggota,
        namaArt: a.nama,
        namaKk: info.namaKK,
        hubunganKeluarga: a.hubKK,
        tglLahir: a.tglLahir,
        jenisKelamin: a.jk,
        statusKawin: a.statusKawin,
        agama: a.agama,
        pendidikan: a.pendidikan,
        pekerjaan: a.pekerjaan,
        alamat: info.alamat,
        rt: info.rt,
        rw: info.rw,
        kecamatan: info.kecamatan,
        kelurahan: info.kelurahan,
        kabKota: info.kabKota,
        provinsi: info.provinsi,
      }),
    ]
  })
}

const LABEL_KOLOM_WARGA: Record<string, string> = {
  nama_art: 'nama warga sasaran',
  nama_kk: 'nama kepala keluarga',
  hubungan_keluarga: 'hubungan dengan kepala keluarga',
  alamat: 'alamat',
  tgl_lahir: 'tanggal lahir warga sasaran',
  rt: 'RT',
  rw: 'RW',
  kecamatan: 'kecamatan',
  kelurahan: 'kelurahan',
  kota: 'kota/kabupaten',
  status_kawin: 'status perkawinan',
  staff: 'petugas',
  jenis_kelamin: 'jenis kelamin warga sasaran',
  agama: 'agama warga sasaran',
  pendidikan: 'pendidikan warga sasaran',
  pekerjaan: 'pekerjaan warga sasaran',
}

export async function simpanWargaSasaran(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  baris: BarisWarga[],
): Promise<void> {
  for (const warga of baris) {
    await tx
      .insert(wargaSudahDiperiksaTable)
      .values(warga)
      .onConflictDoUpdate({
        target: wargaSudahDiperiksaTable.nik,
        set: {
          nama_art: warga.nama_art,
          nama_kk: warga.nama_kk,
          hubungan_keluarga: warga.hubungan_keluarga,
          alamat: warga.alamat,
          tgl_lahir: warga.tgl_lahir,
          rt: warga.rt,
          rw: warga.rw,
          kecamatan: warga.kecamatan,
          kelurahan: warga.kelurahan,
          kota: warga.kota,
          status_kawin: warga.status_kawin,
          staff: warga.staff,
          jenis_kelamin: warga.jenis_kelamin,
          agama: warga.agama,
          pendidikan: warga.pendidikan,
          pekerjaan: warga.pekerjaan,
          updatedAt: new Date(),
        },
      })
  }
}

export async function barisWargaDariPayload(
  rec: JsonRecord,
): Promise<BarisWarga> {
  const info = (rec.info ?? {}) as JsonRecord
  const anggota = Array.isArray(rec.anggota)
    ? (rec.anggota as AnggotaKeluarga[])
    : []
  const suggestion = await saranDasarUntukNik(
    (typeof info.nik === 'string' ? info.nik : '').trim(),
  )
  const { nilai, hilang } = barisDataWargaDariForm({
    info: info as unknown as KeluargaInfo,
    anggota,
    suggestion,
  })
  if (nilai) return nilai
  if (hilang.includes('anggota')) {
    throw new Error(
      'Daftar anggota keluarga harus memuat NIK yang sama dengan NIK sasaran utama, agar data warga bisa disimpan.',
    )
  }
  throw new Error(
    `Data warga sasaran belum lengkap. Isi dulu di form: ${hilang.map((k) => LABEL_KOLOM_WARGA[k] ?? k).join(', ')}.`,
  )
}

export async function barisWargaKeluargaDariPayload(
  rec: JsonRecord,
): Promise<BarisWarga[]> {
  const utama = await barisWargaDariPayload(rec)
  const info = (rec.info ?? {}) as JsonRecord
  const anggota = Array.isArray(rec.anggota)
    ? (rec.anggota as AnggotaKeluarga[])
    : []
  const baris = new Map([[utama.nik, utama]])

  for (const warga of anggota) {
    const nik = warga.nik.trim()
    if (!isValidNik(nik) || baris.has(nik)) continue
    const suggestion = await saranDasarUntukNik(nik)
    const { nilai } = barisDataWargaDariForm({
      info: { ...info, nik } as unknown as KeluargaInfo,
      anggota: [warga],
      suggestion,
      // Pakai data keluarga (utama) sebagai fallback agar ART baru tanpa data import tetap memenuhi kolom wajib warga_sudah_diperiksa.
      fallback: utama,
    })
    if (nilai) baris.set(nik, nilai)
  }

  return [...baris.values()]
}

export async function pastikanNIKDalamWilayah(
  niks: string[],
  kelurahan: string,
): Promise<void> {
  const valid = [...new Set(niks.map((nik) => nik.trim()).filter(isValidNik))]
  if (valid.length === 0) throw new Error('NIK sasaran tidak valid.')
  const [warga, impor] = await Promise.all([
    db
      .select({
        nik: wargaSudahDiperiksaTable.nik,
        kelurahan: wargaSudahDiperiksaTable.kelurahan,
      })
      .from(wargaSudahDiperiksaTable)
      .where(inArray(wargaSudahDiperiksaTable.nik, valid)),
    db
      .select({
        nik: wargaSasaranImportTable.nik,
        kelurahan: wargaSasaranImportTable.kelurahan,
      })
      .from(wargaSasaranImportTable)
      .where(inArray(wargaSasaranImportTable.nik, valid)),
  ])
  const cocok = (value: string | null) =>
    (value ?? '')
      .trim()
      .localeCompare(kelurahan.trim(), 'id', { sensitivity: 'base' }) === 0
  if ([...warga, ...impor].some((row) => !cocok(row.kelurahan))) {
    throw new Error(
      'NIK sasaran atau anggota keluarga berada di luar wilayah kerja akun ini.',
    )
  }
}

export async function queryWargaSudahDiperiksa(kelurahan?: string) {
  return await db
    .select({
      nik: wargaSudahDiperiksaTable.nik,
      publicId: wargaSudahDiperiksaTable.publicId,
      nama_art: wargaSudahDiperiksaTable.nama_art,
      nama_kk: wargaSudahDiperiksaTable.nama_kk,
      kelurahan: wargaSudahDiperiksaTable.kelurahan,
      kecamatan: wargaSudahDiperiksaTable.kecamatan,
      kota: wargaSudahDiperiksaTable.kota,
      rt: wargaSudahDiperiksaTable.rt,
      rw: wargaSudahDiperiksaTable.rw,
      alamat: wargaSudahDiperiksaTable.alamat,
      tgl_lahir: wargaSudahDiperiksaTable.tgl_lahir,
      jenis_kelamin: wargaSudahDiperiksaTable.jenis_kelamin,
    })
    .from(wargaSudahDiperiksaTable)
    .where(
      kelurahan
        ? sql`replace(upper(btrim(${wargaSudahDiperiksaTable.kelurahan})), '''', '') = replace(upper(btrim(${kelurahan})), '''', '')`
        : undefined,
    )
    .orderBy(asc(wargaSudahDiperiksaTable.nama_art))
}

export async function queryWargaImportUntukCakupan(kelurahan?: string) {
  return await db
    .select({
      nik: wargaSasaranImportTable.nik,
      kelurahan: wargaSasaranImportTable.kelurahan,
    })
    .from(wargaSasaranImportTable)
    .where(
      kelurahan
        ? sql`replace(upper(btrim(${wargaSasaranImportTable.kelurahan})), '''', '') = replace(upper(btrim(${kelurahan})), '''', '')`
        : undefined,
    )
}

export type BarisWargaGabungan = {
  ref: string
  rawId: string
  nik: string
  sudahDiperiksa: boolean
  terakhirDiperiksa: string | null
  nikValid: boolean
  needsUpdate: boolean
  nama_art: string
  nama_kk: string
  kelurahan: string
  kecamatan: string
  kota: string
  rt: string
  rw: string
  alamat: string
  tgl_lahir: string
  jenis_kelamin: string
}

// Keberadaan baris warga_sudah_diperiksa menandai pemeriksaan selesai; updatedAt mencatat submit KR terakhir.
const SELECT_GABUNGAN_WARGA = sql`
    1                                 AS "prioritas",
    true                              AS "sudah_diperiksa",
    to_char("updatedAt", 'YYYY-MM-DD') AS "terakhir_diperiksa",
    public_id                         AS "ref",
    nik                              AS "raw_id",
    nik                              AS "nik_tampil",
    true                             AS "nik_valid",
    false                            AS "needs_update",
    nik                              AS "nik",
    nama_art                         AS "nama_art",
    nama_kk                          AS "nama_kk",
    kelurahan                        AS "kelurahan",
    kecamatan                        AS "kecamatan",
    kota                             AS "kota",
    rt                               AS "rt",
    rw                               AS "rw",
    alamat                           AS "alamat",
    to_char(tgl_lahir, 'YYYY-MM-DD') AS "tgl_lahir",
    jenis_kelamin::text              AS "jenis_kelamin"
`

const SELECT_GABUNGAN_IMPORT = sql`
    2                                 AS "prioritas",
    false                             AS "sudah_diperiksa",
    NULL::text                        AS "terakhir_diperiksa",
    public_id                         AS "ref",
    raw_id                           AS "raw_id",
    CASE WHEN length(btrim(nik)) = 16 THEN btrim(nik)
         ELSE lpad(regexp_replace(raw_id, '[^0-9]', '', 'g'), 16, '0')
    END                              AS "nik_tampil",
    (COALESCE(length(btrim(nik)), 0) = 16)  AS "nik_valid",
    (COALESCE(length(btrim(nik)), 0) <> 16) AS "needs_update",
    COALESCE(btrim(nik), '')                     AS "nik",
    COALESCE(btrim(nama_art), '')                AS "nama_art",
    COALESCE(btrim(nama_kk), '')                 AS "nama_kk",
    COALESCE(btrim(kelurahan), '')               AS "kelurahan",
    COALESCE(btrim(kecamatan), '')               AS "kecamatan",
    COALESCE(btrim(kab_kota), '')                AS "kota",
    COALESCE(rt::text, '')                       AS "rt",
    COALESCE(rw::text, '')                       AS "rw",
    COALESCE(btrim(alamat), '')                  AS "alamat",
    COALESCE(to_char(tgl_lahir, 'YYYY-MM-DD'), '') AS "tgl_lahir",
    COALESCE(jenis_kelamin::text, '')             AS "jenis_kelamin"
`

export type RiwayatSasaran = Record<string, boolean | number | string | null>

export interface QuerySasaranParams {
  q: string
  status: 'all' | 'Sudah' | 'Belum'
  kel: string
  page: number
  pageSize: number
  all: boolean
}

export async function querySasaranListPaged(
  p: QuerySasaranParams,
): Promise<{ rows: BarisWargaGabungan[]; total: number }> {
  const q = p.q.trim()
  const where: SQL[] = []

  if (q) {
    const pola = `%${q}%`
    where.push(
      sql`(g."nama_art" ILIKE ${pola} OR g."nama_kk" ILIKE ${pola} OR g."nik_tampil" ILIKE ${pola})`,
    )
  }
  if (p.kel && p.kel !== 'all') {
    where.push(
      sql`replace(upper(btrim(g."kelurahan")), '''', '') = replace(upper(btrim(${p.kel})), '''', '')`,
    )
  }
  if (p.status === 'Sudah' || p.status === 'Belum') {
    where.push(sql`g."sudah_diperiksa" = ${p.status === 'Sudah'}`)
  }

  const whereSql = where.length
    ? sql`WHERE ${sql.join(where, sql` AND `)}`
    : sql``
  const limit = p.all ? null : p.pageSize
  const offset = p.all ? null : (p.page - 1) * p.pageSize
  // Gunakan parameter bind (bukan sql.raw) karena tipe number tidak ditegakkan saat runtime.
  const batas = limit !== null ? sql`LIMIT ${limit} OFFSET ${offset}` : sql``

  const rows = await db.execute(sql`
        WITH gabungan AS (
            SELECT DISTINCT ON (u."nik_tampil")
                u."ref", u."raw_id", u."nik_tampil", u."nik_valid", u."needs_update",
                u."sudah_diperiksa", u."terakhir_diperiksa",
                u."nama_art", u."nama_kk", u."kelurahan", u."kecamatan", u."kota",
                u."rt", u."rw", u."alamat", u."tgl_lahir", u."jenis_kelamin"
            FROM (
                SELECT ${SELECT_GABUNGAN_WARGA}
                FROM warga_sudah_diperiksa
                UNION ALL
                SELECT ${SELECT_GABUNGAN_IMPORT}
                FROM warga_sasaran_import
            ) u
            ORDER BY u."nik_tampil", u."prioritas"
        )
        SELECT g.*, COUNT(*) OVER () AS "total"
        FROM gabungan g
        ${whereSql}
        ORDER BY g."nama_art" ASC, g."nik_tampil"
        ${batas}
    `)
  const rowsOut = (rows as unknown as Array<Record<string, unknown>>).map(
    (r) => ({
      ref: String(r.ref ?? ''),
      rawId: String(r.raw_id ?? ''),
      nik: String(r.nik_tampil ?? ''),
      sudahDiperiksa: Boolean(r.sudah_diperiksa),
      terakhirDiperiksa: r.terakhir_diperiksa
        ? String(r.terakhir_diperiksa)
        : null,
      nikValid: Boolean(r.nik_valid),
      needsUpdate: Boolean(r.needs_update),
      nama_art: String(r.nama_art ?? ''),
      nama_kk: String(r.nama_kk ?? ''),
      kelurahan: String(r.kelurahan ?? ''),
      kecamatan: String(r.kecamatan ?? ''),
      kota: String(r.kota ?? ''),
      rt: String(r.rt ?? ''),
      rw: String(r.rw ?? ''),
      alamat: String(r.alamat ?? ''),
      tgl_lahir: String(r.tgl_lahir ?? ''),
      jenis_kelamin: String(r.jenis_kelamin ?? ''),
    }),
  )
  const total = rowsOut.length
    ? Number((rows[0] as { total?: unknown }).total ?? rowsOut.length)
    : rowsOut.length
  return { rows: rowsOut, total }
}

export async function querySasaranByRef(
  ref: string,
): Promise<BarisWargaGabungan | null> {
  const cari = ref.trim()
  // Cegah cast ::uuid gagal pada path sembarang agar kembali null, bukan 500.
  if (!refSasaranValid(cari)) return null
  const rows = await db.execute(sql`
        SELECT ${SELECT_GABUNGAN_WARGA}
        FROM warga_sudah_diperiksa
        WHERE public_id = ${cari}::uuid
        UNION ALL
        SELECT ${SELECT_GABUNGAN_IMPORT}
        FROM warga_sasaran_import
        WHERE public_id = ${cari}::uuid
        ORDER BY "prioritas"
        LIMIT 1
    `)
  const [row] = rows as unknown as Array<Record<string, unknown>>
  if (!row) return null
  return {
    ref: String(row.ref ?? ''),
    rawId: String(row.raw_id ?? ''),
    nik: String(row.nik_tampil ?? ''),
    sudahDiperiksa: Boolean(row.sudah_diperiksa),
    terakhirDiperiksa: row.terakhir_diperiksa
      ? String(row.terakhir_diperiksa)
      : null,
    nikValid: Boolean(row.nik_valid),
    needsUpdate: Boolean(row.needs_update),
    nama_art: String(row.nama_art ?? ''),
    nama_kk: String(row.nama_kk ?? ''),
    kelurahan: String(row.kelurahan ?? ''),
    kecamatan: String(row.kecamatan ?? ''),
    kota: String(row.kota ?? ''),
    rt: String(row.rt ?? ''),
    rw: String(row.rw ?? ''),
    alamat: String(row.alamat ?? ''),
    tgl_lahir: String(row.tgl_lahir ?? ''),
    jenis_kelamin: String(row.jenis_kelamin ?? ''),
  }
}

export function ringkasPemeriksaanSasaran(items: PenilaianRiwayat[]): Array<{
  sasaran: SasaranKey
  label: string
  nilai: Array<{ label: string; value: string; kind: string }>
  indikator: string[]
  tandaBahaya: string[]
  prioritas: string[]
}> {
  return items.map((item) => {
    const definisi = SASARAN_DEF_BY_KEY[item.sasaran]
    return {
      sasaran: item.sasaran,
      label: definisi.label,
      nilai: definisi.kolom.flatMap((field) => {
        const value = item.values[field.key]?.trim()
        return value ? [{ label: field.label, value, kind: field.kind }] : []
      }),
      indikator: definisi.bools
        .filter((field) => item.checks[field.key])
        .map((field) => field.label),
      tandaBahaya: definisi.baha
        .filter((field) => item.checks[field.key])
        .map((field) => field.label),
      prioritas: item.prioritas,
    }
  })
}

const { rawId: _rawIdRiwayat, ...KOLOM_RIWAYAT_KS } =
  getColumns(riwayatKsImport)

// Prioritaskan raw_id (FK 1:1 riwayat_ks_import); NIK hanya cadangan karena warga_sudah_diperiksa tak menyimpan raw_id.
export async function queryRiwayatKsUntukWarga(kunci: {
  rawId: string
  nik: string
  kelurahan?: string
}): Promise<{ ada: boolean; nilai: RiwayatSasaran }> {
  const rawId = kunci.rawId.trim()
  const nik = kunci.nik.trim()
  if (!rawId && !nik) return { ada: false, nilai: {} }

  const syarat = rawId
    ? eq(riwayatKsImport.rawId, rawId)
    : or(
        eq(wargaSasaranImportTable.nik, nik),
        eq(wargaSasaranImportTable.rawId, nik),
      )

  const [nilai] = await db
    .select(KOLOM_RIWAYAT_KS)
    .from(riwayatKsImport)
    .leftJoin(
      wargaSasaranImportTable,
      eq(wargaSasaranImportTable.rawId, riwayatKsImport.rawId),
    )
    .where(
      and(
        syarat,
        kunci.kelurahan
          ? sql`replace(upper(btrim(${wargaSasaranImportTable.kelurahan})), '''', '') = replace(upper(btrim(${kunci.kelurahan})), '''', '')`
          : undefined,
      ),
    )
    .limit(1)
  return nilai ? { ada: true, nilai } : { ada: false, nilai: {} }
}

export async function queryRiwayatKsUntukNik(
  nik: string,
  kelurahan?: string,
): Promise<RiwayatSasaran> {
  const [row] = await db
    .select(KOLOM_RIWAYAT_KS)
    .from(wargaSasaranImportTable)
    .leftJoin(
      riwayatKsImport,
      eq(riwayatKsImport.rawId, wargaSasaranImportTable.rawId),
    )
    .where(
      and(
        or(
          eq(wargaSasaranImportTable.nik, nik),
          eq(wargaSasaranImportTable.rawId, nik),
          // Cocok dengan NIK sementara yang dibentuk `SELECT_GABUNGAN_IMPORT`.
          sql`lpad(regexp_replace(${wargaSasaranImportTable.rawId}, '[^0-9]', '', 'g'), 16, '0') = ${nik}`,
        ),
        kelurahan
          ? sql`replace(upper(btrim(${wargaSasaranImportTable.kelurahan})), '''', '') = replace(upper(btrim(${kelurahan})), '''', '')`
          : undefined,
      ),
    )
    .orderBy(asc(wargaSasaranImportTable.rawId))
    .limit(1)
  return row ?? {}
}

export async function querySurveyStatsByNik(
  niks?: string[],
  termasukAnggota = true,
  rentang?: { dari?: string; sampai?: string; formKode?: string },
  kelurahan?: string,
): Promise<Array<{ nik: string; total: number; terakhir: string | null }>> {
  if (niks && niks.length === 0) return []
  const filterNik = niks
    ? sql`AND anggota->>'nik' IN (${sql.join(
        niks.map((nik) => sql`${nik}`),
        sql`, `,
      )})`
    : sql``
  const filterWargaNik = niks
    ? sql`AND s."wargaNik" IN (${sql.join(
        niks.map((nik) => sql`${nik}`),
        sql`, `,
      )})`
    : sql``
  const filterDari = rentang?.dari
    ? sql`AND s."tanggal" >= ${rentang.dari}::date`
    : sql``
  const filterSampai = rentang?.sampai
    ? sql`AND s."tanggal" <= ${rentang.sampai}::date`
    : sql``
  const filterWilayahUtama = kelurahan
    ? sql`AND EXISTS (SELECT 1 FROM warga_sudah_diperiksa scope_w WHERE scope_w.nik = s."wargaNik" AND replace(upper(btrim(scope_w."kelurahan")), '''', '') = replace(upper(btrim(${kelurahan})), '''', ''))`
    : sql``
  const filterWilayahAnggota = kelurahan
    ? sql`AND replace(upper(btrim(e.value->'info'->>'kelurahan')), '''', '') = replace(upper(btrim(${kelurahan})), '''', '')`
    : sql``
  const joinForm = rentang?.formKode
    ? sql`JOIN form_versions fv ON fv.id = s."formVersionId"
          JOIN forms f ON f.id = fv."formId"`
    : sql``
  const filterForm = rentang?.formKode
    ? sql`AND f.kode = ${rentang.formKode}`
    : sql``
  const joinFormAnggota = rentang?.formKode
    ? sql`JOIN forms f ON f.id = fv."formId"`
    : sql``
  const kunjunganAnggota = termasukAnggota
    ? sql`UNION
          SELECT anggota->>'nik' AS nik, s."tanggal"
          FROM surveys s
          JOIN survey_entries e ON e."surveyId" = s.id
          JOIN form_versions fv ON fv.id = s."formVersionId"
          ${joinFormAnggota}
          CROSS JOIN LATERAL jsonb_array_elements(fv."schema"->'sections') section
          CROSS JOIN LATERAL jsonb_array_elements(section->'fields') field
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(e.value->'anggota') = 'array'
              THEN e.value->'anggota' ELSE '[]'::jsonb END
          ) anggota
          WHERE field->>'id' = e."fieldId"::text
            AND field->>'name' = 'penyimpanan::record_legacy'
            AND anggota->>'nik' ~ '^[0-9]{16}$'
            ${filterNik}
            ${filterForm}
            ${filterDari}
            ${filterSampai}
            ${filterWilayahAnggota}`
    : sql``
  const rows = await db.execute(sql`
        WITH kunjungan AS (
          SELECT s."wargaNik" AS nik, s."tanggal"
          FROM surveys s
          ${joinForm}
          WHERE s."wargaNik" IS NOT NULL ${filterWargaNik} ${filterForm} ${filterDari} ${filterSampai} ${filterWilayahUtama}
          ${kunjunganAnggota}
        )
        SELECT nik, COUNT(*)::int AS total, MAX("tanggal")::text AS terakhir
        FROM kunjungan
        GROUP BY nik
    `)
  return rows as unknown as Array<{
    nik: string
    total: number
    terakhir: string | null
  }>
}
