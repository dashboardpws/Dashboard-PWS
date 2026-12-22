import {
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  varchar,
  boolean,
  timestamp,
  uuid,
  jsonb,
  unique,
  uniqueIndex,
  smallint,
} from 'drizzle-orm/pg-core'

import { sql } from 'drizzle-orm'
import {
  hubunganKeluargaEnum,
  jenisKelaminEnum,
  statusKawinEnum,
  agama,
  pekerjaan,
  pendidikanEnum,
  fasKes,
  auditAction,
} from './type-enum'
import type { FormDefinition } from '@/lib/form-builder/form-schema'

// WAJIB withTimezone: true pada kolom timestamp: driver postgres v3 membaca
// timestamp without time zone sebagai waktu lokal (bergeser 7 jam di WIB); kolom date dikecualikan.
// Semua tabel memakai pgTable.withRLS tanpa policy permissive agar jalur PostgREST
// anon/authenticated ditolak, sementara server terkoneksi sebagai table owner (melewati RLS).

// HANYA memuat warga yang sudah pernah diperiksa/dikunjungi.
// Untuk populasi sasaran penuh termasuk yang belum diperiksa, lihat `wargaSasaranImportTable`.
export const wargaSudahDiperiksaTable = pgTable.withRLS(
  'warga_sudah_diperiksa',
  {
    nik: varchar({ length: 16 }).notNull().primaryKey(),
    publicId: uuid('public_id').notNull().defaultRandom(),
    nama_art: varchar({ length: 255 }).notNull(),
    nama_kk: varchar({ length: 255 }).notNull(),
    hubungan_keluarga: hubunganKeluargaEnum().notNull(),
    alamat: text().notNull(),
    tgl_lahir: date().notNull(),
    rt: varchar({ length: 3 }).notNull(),
    rw: varchar({ length: 3 }).notNull(),
    kecamatan: text().notNull(),
    kelurahan: text().notNull(),
    kota: text().notNull(),
    status_kawin: statusKawinEnum().notNull(),
    staff: uuid()
      .notNull()
      .references(() => users.id),
    jenis_kelamin: jenisKelaminEnum().notNull(),
    wanita_usia_hamil: boolean().notNull(),
    agama: agama().notNull(),
    pendidikan: pendidikanEnum().notNull(),
    pekerjaan: pekerjaan().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('data_warga_public_id_idx').on(t.publicId)],
)

export const wilayahKerja = pgTable.withRLS(
  'wilayah_kerja',
  {
    id: smallint().primaryKey().notNull().generatedAlwaysAsIdentity(),
    kecamatan: text().notNull(),
    kelurahan: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('wilayah_kerja_kecamatan_kelurahan').on(
      t.kecamatan,
      t.kelurahan,
    ),
  ],
)

export const fasilitasKesehatan = pgTable.withRLS(
  'fasilitas_kesehatan',
  {
    id: smallint().primaryKey().notNull().generatedAlwaysAsIdentity(),
    wilayahKerjaId: smallint()
      .notNull()
      .references(() => wilayahKerja.id, {
        onDelete: 'cascade',
        onUpdate: 'cascade',
      }),
    fasKesType: fasKes().notNull(),
    nama: varchar({ length: 20 }).notNull(),
    alamat: text().notNull(),
    rt: varchar({ length: 3 }),
    rw: varchar({ length: 3 }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('fasilitas_kesehatan_wilayah_kerja_id_idx').on(t.wilayahKerjaId),
  ],
)

export const prioritasProgram = pgTable.withRLS('prioritas_program', {
  id: smallint().primaryKey().notNull().generatedAlwaysAsIdentity(),
  kode: varchar({ length: 50 }).notNull().unique(),
  nama: varchar({ length: 50 }).notNull().unique(),
  urutan: smallint().notNull().default(0),
  aktif: boolean().notNull().default(true),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
})

// email, passwordHash, dan fasKesId nullable untuk baris kader lama dan akun admin murni via CLI.
export const users = pgTable.withRLS(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    // RESTRICT agar hapus faskes tidak ikut menghapus referensi petugas yang dipakai audit_logs.
    fasKesId: smallint().references(() => fasilitasKesehatan.id, {
      onDelete: 'restrict',
      onUpdate: 'cascade',
    }),
    nama: varchar({ length: 255 }).notNull(),
    email: varchar({ length: 255 }),
    passwordHash: text('password_hash'),
    isAdmin: boolean('is_admin').notNull().default(false),
    phone: varchar({ length: 20 }),
    aktif: boolean().notNull().default(true),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('users_fas_kes_id_idx').on(t.fasKesId),
    uniqueIndex('users_email_unique').on(t.email),
    // Jaga agar input langsung lewat SQL tetap huruf kecil tanpa spasi pinggir.
    check(
      'users_email_lowercase_check',
      sql`(email IS NULL OR email = lower(btrim(email)))`,
    ),
  ],
)

export const forms = pgTable.withRLS(
  'forms',
  {
    id: smallint().primaryKey().notNull().generatedAlwaysAsIdentity(),
    nama: varchar({ length: 100 }).notNull().unique(),
    // Kunci stabil form bawaan agar tahan rename `nama`; NULL untuk form buatan manual.
    kode: varchar({ length: 50 }),
    // False untuk form non-warga (mis. kegiatan); dijaga backend karena lintas tabel.
    subjekWargaWajib: boolean().notNull().default(true),
    deskripsi: text(),
    aktif: boolean().notNull().default(true),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('forms_kode_key').on(t.kode)],
)

export const formVersions = pgTable.withRLS(
  'form_versions',
  {
    id: uuid().primaryKey().defaultRandom(),
    formId: smallint()
      .notNull()
      .references(() => forms.id, { onDelete: 'cascade' }),
    version: integer().notNull(),
    schema: jsonb('schema').$type<FormDefinition>().notNull(),
    status: varchar({ length: 20 }).notNull().default('draft'),
    publishedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('form_versions_form_id_version').on(t.formId, t.version),
    index('form_versions_form_id_status_idx').on(t.formId, t.status),
    check(
      'form_versions_status_check',
      sql`((status)::text = ANY ((ARRAY['draft'::character varying, 'published'::character varying, 'archived'::character varying])::text[]))`,
    ),
    check('form_versions_version_check', sql`(version >= 1)`),
    check(
      'form_versions_published_at_check',
      sql`(((status)::text <> 'published'::text) OR ("publishedAt" IS NOT NULL))`,
    ),
  ],
)

export const surveys = pgTable.withRLS(
  'surveys',
  {
    id: uuid().primaryKey().defaultRandom(),
    formVersionId: uuid()
      .notNull()
      .references(() => formVersions.id),
    // Nullable untuk form non-warga; wajib/tidaknya dijaga backend lewat forms.subjekWargaWajib.
    wargaNik: varchar({ length: 16 }).references(
      () => wargaSudahDiperiksaTable.nik,
    ),
    petugasId: uuid()
      .notNull()
      .references(() => users.id),
    tanggal: date().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('surveys_form_version_id_idx').on(t.formVersionId),
    index('surveys_warga_nik_idx').on(t.wargaNik),
    index('surveys_petugas_id_idx').on(t.petugasId),
    index('surveys_tanggal_idx').on(t.tanggal),
    index('surveys_petugas_tanggal_idx').on(t.petugasId, t.tanggal),
  ],
)

export const surveyEntries = pgTable.withRLS(
  'survey_entries',
  {
    id: uuid().primaryKey().defaultRandom(),
    surveyId: uuid()
      .notNull()
      .references(() => surveys.id, { onDelete: 'cascade' }),
    // Tanpa FK karena target field hidup di JSONB form_versions.schema; divalidasi backend.
    fieldId: uuid().notNull(),
    value: jsonb(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('survey_entries_survey_id_field_id').on(t.surveyId, t.fieldId),
    index('survey_entries_field_id_idx').on(t.fieldId),
  ],
)

export const auditLogs = pgTable.withRLS(
  'audit_logs',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid().references(() => users.id, { onDelete: 'set null' }),
    aksi: auditAction().notNull(),
    entitas: varchar({ length: 40 }).notNull(),
    entitasId: varchar({ length: 64 }),
    // Simpan NIK tersamar (4 depan + 4 belakang); jangan tulis NIK mentah ke tabel audit.
    nikMasked: varchar({ length: 16 }),
    sebelum: jsonb(),
    sesudah: jsonb(),
    ip: varchar({ length: 64 }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('audit_logs_user_created_idx').on(t.userId, t.createdAt),
    index('audit_logs_entitas_idx').on(t.entitas, t.entitasId),
    index('audit_logs_created_idx').on(t.createdAt),
  ],
)

export const validSession = pgTable.withRLS(
  'valid_session',
  {
    uid: uuid().primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
  },
  (t) => [
    index('valid_session_user_id_idx').on(t.userId),
    index('valid_session_expires_at_idx').on(t.expiresAt),
  ],
)

// Disimpan di DB agar rate limit berlaku lintas instance serverless.
export const loginAttempts = pgTable.withRLS(
  'login_attempts',
  {
    kunci: varchar({ length: 64 }).primaryKey(),
    gagalBerturut: integer('gagal_berturut').notNull().default(0),
    terkunciSampai: timestamp('terkunci_sampai', { withTimezone: true }),
    terakhirGagal: timestamp('terakhir_gagal', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index('login_attempts_terakhir_gagal_idx').on(t.terakhirGagal)],
)

export const pushSubscriptions = pgTable.withRLS(
  'push_subscriptions',
  {
    id: uuid().primaryKey().defaultRandom(),
    endpoint: text().notNull(),
    p256dh: text().notNull(),
    auth: text().notNull(),
    userAgent: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp({ withTimezone: true }),
  },
  (t) => [unique('push_subscriptions_endpoint_unique').on(t.endpoint)],
)

// Klaim idempotensi cron (ON CONFLICT DO NOTHING; kunci dari idempotensi-cron.ts) agar retry/overlap tidak menggandakan push.
export const cronNotifikasiTerkirim = pgTable.withRLS(
  'cron_notifikasi_terkirim',
  {
    kunci: varchar({ length: 80 }).primaryKey(),
    hari: date().notNull(),
    terkirim: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
)
