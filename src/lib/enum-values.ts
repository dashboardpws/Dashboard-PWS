// Dipakai ulang oleh pgEnum di `src/lib/schema/type-enum.ts`; mengubah nilai butuh `ALTER TYPE` di Postgres.
export const STATUS_KAWIN_VALUES = [
  'belum kawin',
  'kawin',
  'cerai mati',
  'cerai hidup',
] as const
export const JENIS_KELAMIN_VALUES = ['laki-laki', 'perempuan'] as const
export const HUBUNGAN_KELUARGA_VALUES = [
  'Kepala Keluarga',
  'Orang Tua',
  'Suami',
  'Istri',
  'Anak',
  'Mertua',
  'Menantu',
  'Cucu',
  'Pembantu',
  'Famili lain',
  'Lainnya',
] as const
export const PENDIDIKAN_VALUES = [
  'SLTA/Sederajat',
  'Tidak/Belum Sekolah',
  'Belum Tamat SD/Sederajat',
  'SLTP/Sederajat',
  'Strata III',
  'Diploma IV/Strata I',
  'Akademi/Diploma III/ Sarjana Muda',
  'Tamat SD/Sederajat',
  'Strata-II',
  'Diploma I/II',
] as const
export const AGAMA_VALUES = [
  'Budha',
  'Hindu',
  'Islam',
  'Katholik',
  'Kristen',
  'Konghucu',
] as const
export const PEKERJAAN_VALUES = [
  'Petani',
  'Buruh',
  'Nelayan',
  'PNS',
  'Pedagang',
  'SWASTA',
  'IRT',
  'Pelajar/Mahasiswa',
  'Tidak Bekerja',
  'Lainnya',
] as const
export const FAS_KES_VALUES = ['Posyandu', 'Pustu'] as const
