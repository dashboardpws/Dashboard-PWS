import {
  date,
  index,
  pgPolicy,
  pgTable,
  text,
  varchar,
  boolean,
  smallint,
  numeric,
  uuid,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import {
  hubunganKeluargaEnum,
  jenisKelaminEnum,
  statusKawinEnum,
  agama,
  pendidikanEnum,
} from './type-enum'

// Daftar sasaran impor (termasuk warga yang belum diperiksa).
// Warga yang sudah diperiksa masuk ke `wargaSudahDiperiksaTable`.
export const wargaSasaranImportTable = pgTable.withRLS(
  'warga_sasaran_import',
  {
    rawId: varchar('raw_id').primaryKey(),
    publicId: uuid('public_id').notNull().defaultRandom(),
    namaKk: varchar('nama_kk'),
    nik: varchar('nik'),
    jumlahArt: smallint('jumlah_art'),
    namaArt: varchar('nama_art'),
    hubunganKeluarga: hubunganKeluargaEnum('hubungan_keluarga'),
    tglLahir: date('tgl_lahir', { mode: 'string' }),
    jenisKelamin: jenisKelaminEnum('jenis_kelamin'),
    statusKawin: statusKawinEnum('status_kawin'),
    agama: agama(),
    pendidikan: pendidikanEnum(),
    pekerjaan: text(),
    alamat: text(),
    provinsi: text(),
    kabKota: text('kab_kota'),
    kecamatan: text(),
    kelurahan: text(),
    rw: smallint(),
    rt: smallint(),
    iksBesar: numeric('iks_besar'),
  },
  (t) => [
    index('data_warga_import_nik_idx').on(t.nik),
    uniqueIndex('data_warga_import_public_id_idx').on(t.publicId),
    // Index GIN trigram tidak bisa dinyatakan di Drizzle IndexBuilder;
    // dibuat lewat drizzle/manual/20261001_data_warga_import-index.sql.
    pgPolicy('Allow read-only access', {
      as: 'restrictive',
      for: 'select',
      to: ['authenticated'],
      using: sql`true`,
    }),
  ],
)

export const riwayatKsImport = pgTable.withRLS(
  'riwayat_ks_import',
  {
    rawId: varchar('raw_id')
      .primaryKey()
      .references(() => wargaSasaranImportTable.rawId, {
        onUpdate: 'cascade',
        onDelete: 'cascade',
      }),
    kepesertaanJkn: boolean('kepesertaan_jkn'),
    merokok: boolean(),
    tersediaSaranaAirBersih: boolean('tersedia_sarana_air_bersih'),
    jenisSumberAirTerlindung: text('jenis_sumber_air_terlindung'),
    tersediaJambanKeluarga: boolean('tersedia_jamban_keluarga'),
    jenisJambanSaniter: text('jenis_jamban_saniter'),
    diagnosisOdgj: boolean('diagnosis_odgj'),
    minumObatOdgjTeratur: boolean('minum_obat_odgj_teratur'),
    adaArtDipasung: boolean('ada_art_dipasung'),
    perilakuBabDijamban: text('perilaku_bab_dijamban'),
    perilakuPenggunaanAirBersih: text('perilaku_penggunaan_air_bersih'),
    diagnosisTbParu: boolean('diagnosis_tb_paru'),
    minumObatTbTeratur: boolean('minum_obat_tb_teratur'),
    batukBerdahakLebihDari2Minggu: boolean(
      'batuk_berdahak_lebih_dari_2_minggu',
    ),
    diagnosisHipertensi: boolean('diagnosis_hipertensi'),
    pengkuranTekananDarah: boolean('pengkuran_tekanan_darah'),
    minumObatHipertensiTeratur: boolean('minum_obat_hipertensi_teratur'),
    sistolik: smallint(),
    diastolik: smallint(),
    pakaiKb: boolean('pakai_kb'),
    ketKb: text('ket_kb'),
    persalinanDiFaskes: boolean('persalinan_di_faskes'),
    asiEksklusif: boolean('asi_eksklusif'),
    imunisasiLengkap: boolean('imunisasi_lengkap'),
  },
  () => [
    pgPolicy('Allow read-only access', {
      as: 'restrictive',
      for: 'select',
      to: ['authenticated'],
      using: sql`true`,
    }),
  ],
)
