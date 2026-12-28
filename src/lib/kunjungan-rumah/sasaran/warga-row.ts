import type {
  AnggotaKeluarga,
  KeluargaInfo,
} from '@/lib/kunjungan-rumah/models'
import { isValidNik } from '@/lib/utils'
import {
  AGAMA_VALUES as ENUM_AGAMA,
  HUBUNGAN_KELUARGA_VALUES as ENUM_HUBUNGAN_KELUARGA,
  JENIS_KELAMIN_VALUES as ENUM_JENIS_KELAMIN,
  PEKERJAAN_VALUES as ENUM_PEKERJAAN,
  PENDIDIKAN_VALUES as ENUM_PENDIDIKAN,
  STATUS_KAWIN_VALUES as ENUM_STATUS_KAWIN,
} from '@/lib/schema/type-enum'

export {
  ENUM_AGAMA,
  ENUM_HUBUNGAN_KELUARGA,
  ENUM_JENIS_KELAMIN,
  ENUM_PEKERJAAN,
  ENUM_PENDIDIKAN,
  ENUM_STATUS_KAWIN,
}

function label<T extends string>(
  daftar: readonly T[],
  v: string | null | undefined,
): T | null {
  const s = (v ?? '').trim()
  return (daftar as readonly string[]).includes(s) ? (s as T) : null
}

// Pasangan identik ditulis eksplisit karena balik() memakainya untuk mengisi <select>;
// Diploma I/II dan Strata III tidak dipetakan karena tidak ada opsi form-nya.
const DARI_JK: Record<string, string> = { L: 'laki-laki', P: 'perempuan' }
const DARI_HUB_KK: Record<string, string> = {
  'Kepala Keluarga': 'Kepala Keluarga',
  Istri: 'Istri',
  Anak: 'Anak',
  Menantu: 'Menantu',
  Cucu: 'Cucu',
  'Orang tua': 'Orang Tua',
  Mertua: 'Mertua',
  'Famili lain': 'Famili lain',
  Lainnya: 'Lainnya',
}
const DARI_KAWIN: Record<string, string> = {
  Kawin: 'kawin',
  'Belum kawin': 'belum kawin',
  'Cerai hidup': 'cerai hidup',
  'Cerai mati': 'cerai mati',
}
const DARI_PENDIDIKAN: Record<string, string> = {
  'Tidak sekolah': 'Tidak/Belum Sekolah',
  SD: 'Tamat SD/Sederajat',
  SMP: 'SLTP/Sederajat',
  SMA: 'SLTA/Sederajat',
  'D1/D3': 'Akademi/Diploma III/ Sarjana Muda',
  S1: 'Diploma IV/Strata I',
  'S2/S3': 'Strata-II',
}
const DARI_PEKERJAAN: Record<string, string> = {
  Petani: 'Petani',
  Buruh: 'Buruh',
  Nelayan: 'Nelayan',
  PNS: 'PNS',
  Pedagang: 'Pedagang',
  Swasta: 'SWASTA',
  IRT: 'IRT',
  'Pelajar/Mahasiswa': 'Pelajar/Mahasiswa',
  'Tidak bekerja': 'Tidak Bekerja',
  Lainnya: 'Lainnya',
}

function dariPeta(peta: Record<string, string>, v: string): string | null {
  const s = v.trim()
  if (!s) return null
  if (s in peta) return peta[s]!
  return null
}

export const keAgama = (v: string | null | undefined) => label(ENUM_AGAMA, v)
export const keJenisKelamin = (v: string | null | undefined) =>
  label(
    ENUM_JENIS_KELAMIN,
    dariPeta(DARI_JK, (v ?? '').trim()) ?? (v ?? '').trim(),
  )
export const keHubunganKeluarga = (v: string | null | undefined) =>
  label(
    ENUM_HUBUNGAN_KELUARGA,
    dariPeta(DARI_HUB_KK, (v ?? '').trim()) ?? (v ?? '').trim(),
  )
export const keStatusKawin = (v: string | null | undefined) =>
  label(
    ENUM_STATUS_KAWIN,
    dariPeta(DARI_KAWIN, (v ?? '').trim()) ?? (v ?? '').trim(),
  )
export const kePendidikan = (v: string | null | undefined) =>
  label(
    ENUM_PENDIDIKAN,
    dariPeta(DARI_PENDIDIKAN, (v ?? '').trim()) ?? (v ?? '').trim(),
  )
export const kePekerjaan = (v: string | null | undefined) =>
  label(
    ENUM_PEKERJAAN,
    dariPeta(DARI_PEKERJAAN, (v ?? '').trim()) ?? (v ?? '').trim(),
  )

function balik(peta: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [opsi, nilai] of Object.entries(peta)) out[nilai] = opsi
  return out
}
const KE_JK = balik(DARI_JK)
const KE_HUB_KK = balik(DARI_HUB_KK)
const KE_KAWIN = balik(DARI_KAWIN)
const KE_PENDIDIKAN = balik(DARI_PENDIDIKAN)
const KE_PEKERJAAN = balik(DARI_PEKERJAAN)

export const opsiJk = (v: string | null | undefined) =>
  v ? (KE_JK[v] ?? '') : ''
export const opsiHubKK = (v: string | null | undefined) =>
  v ? (KE_HUB_KK[v] ?? '') : ''
export const opsiKawin = (v: string | null | undefined) =>
  v ? (KE_KAWIN[v] ?? '') : ''
export const opsiPendidikan = (v: string | null | undefined) =>
  v ? (KE_PENDIDIKAN[v] ?? '') : ''
export const opsiPekerjaan = (v: string | null | undefined) =>
  v ? (KE_PEKERJAAN[v] ?? '') : ''

export interface SasaranSuggestion {
  /** NIK untuk baris warga_sudah_diperiksa, raw_id untuk baris warga_sasaran_import. */
  rawId: string
  /** Hanya ada pada baris warga_sasaran_import; null untuk warga_sudah_diperiksa. */
  jumlahArt?: number | null
  nik: string
  namaArt: string
  namaKk: string
  hubunganKeluarga: string | null
  tglLahir: string | null
  jenisKelamin: string | null
  statusKawin: string | null
  agama: string | null
  pendidikan: string | null
  pekerjaan: string | null
  alamat: string | null
  rt: string | null
  rw: string | null
  kecamatan: string | null
  kelurahan: string | null
  kabKota: string | null
  provinsi: string | null
}

export interface BarisWarga {
  nik: string
  nama_art: string
  nama_kk: string
  hubungan_keluarga: (typeof ENUM_HUBUNGAN_KELUARGA)[number]
  alamat: string
  tgl_lahir: string
  rt: string
  rw: string
  kecamatan: string
  kelurahan: string
  kota: string
  status_kawin: (typeof ENUM_STATUS_KAWIN)[number]
  staff: string
  jenis_kelamin: (typeof ENUM_JENIS_KELAMIN)[number]
  wanita_usia_hamil: boolean
  agama: (typeof ENUM_AGAMA)[number]
  pendidikan: (typeof ENUM_PENDIDIKAN)[number]
  pekerjaan: (typeof ENUM_PEKERJAAN)[number]
}

export interface HasilBarisWarga {
  nilai: BarisWarga | null
  hilang: string[]
}

function teks(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}

export function anggotaKepalaKeluarga(
  anggota: AnggotaKeluarga[],
  nikSasaran: string,
): AnggotaKeluarga | null {
  const nik = nikSasaran.trim()
  if (!nik) return null
  return anggota.find((a) => a.nik.trim() === nik) ?? null
}

export function barisDataWargaDariForm(input: {
  info: KeluargaInfo
  anggota: AnggotaKeluarga[]
  suggestion: SasaranSuggestion | null
  fallback?: BarisWarga
}): HasilBarisWarga {
  const { info, anggota, suggestion, fallback } = input
  const nik = teks(info.nik)
  const kk = anggotaKepalaKeluarga(anggota, nik)

  const ambil = (
    dariForm: string,
    dariSuggestion: string | null | undefined,
    dariFallback: string | undefined,
  ): string => {
    const f = dariForm.trim()
    if (f) return f
    return (dariSuggestion ?? dariFallback ?? '').trim()
  }

  const kandidat = {
    nik,
    nama_art: ambil(kk?.nama ?? '', suggestion?.namaArt, fallback?.nama_art),
    nama_kk: ambil(info.namaKK, suggestion?.namaKk, fallback?.nama_kk),
    alamat: ambil(info.alamat, suggestion?.alamat, fallback?.alamat),
    tgl_lahir: ambil(
      kk?.tglLahir ?? '',
      suggestion?.tglLahir,
      fallback?.tgl_lahir,
    ),
    rt: ambil(teks(info.rt), suggestion?.rt, fallback?.rt),
    rw: ambil(teks(info.rw), suggestion?.rw, fallback?.rw),
    kecamatan: ambil(
      info.kecamatan,
      suggestion?.kecamatan,
      fallback?.kecamatan,
    ),
    kelurahan: ambil(
      info.kelurahan,
      suggestion?.kelurahan,
      fallback?.kelurahan,
    ),
    kota: ambil(info.kabKota, suggestion?.kabKota, fallback?.kota),
    staff: teks(info.petugasId) || fallback?.staff || '',
  }

  const relasi = {
    hubungan_keluarga:
      keHubunganKeluarga(kk?.hubKK || suggestion?.hubunganKeluarga) ??
      fallback?.hubungan_keluarga ??
      null,
    status_kawin:
      keStatusKawin(kk?.statusKawin || suggestion?.statusKawin) ??
      fallback?.status_kawin ??
      null,
    jenis_kelamin:
      keJenisKelamin(kk?.jk || suggestion?.jenisKelamin) ??
      fallback?.jenis_kelamin ??
      null,
    // Tetap baca kk?.agama lebih dulu agar field agama buatan Form Builder langsung terpakai.
    agama:
      keAgama(typeof kk?.agama === 'string' ? kk.agama : suggestion?.agama) ??
      fallback?.agama ??
      null,
    pendidikan:
      kePendidikan(kk?.pendidikan || suggestion?.pendidikan) ??
      fallback?.pendidikan ??
      null,
    pekerjaan:
      kePekerjaan(
        typeof kk?.pekerjaan === 'string'
          ? kk.pekerjaan
          : suggestion?.pekerjaan,
      ) ??
      fallback?.pekerjaan ??
      null,
  }

  if (!nik || !isValidNik(nik)) return { nilai: null, hilang: ['nik'] }

  const hilang = [
    ...Object.entries(kandidat)
      .filter(([k, v]) => k !== 'nik' && !v)
      .map(([k]) => k),
    ...Object.entries(relasi)
      .filter(([, v]) => v === null)
      .map(([k]) => k),
  ]
  if (kk === null) hilang.push('anggota')
  if (hilang.length > 0) return { nilai: null, hilang }

  return {
    nilai: {
      nik: kandidat.nik,
      nama_art: kandidat.nama_art,
      nama_kk: kandidat.nama_kk,
      alamat: kandidat.alamat,
      tgl_lahir: kandidat.tgl_lahir,
      rt: kandidat.rt,
      rw: kandidat.rw,
      kecamatan: kandidat.kecamatan,
      kelurahan: kandidat.kelurahan,
      kota: kandidat.kota,
      staff: kandidat.staff,
      hubungan_keluarga: relasi.hubungan_keluarga!,
      status_kawin: relasi.status_kawin!,
      jenis_kelamin: relasi.jenis_kelamin!,
      agama: relasi.agama!,
      pendidikan: relasi.pendidikan!,
      pekerjaan: relasi.pekerjaan!,
      // Belum ada field sumber di form maupun data import.
      wanita_usia_hamil: false,
    },
    hilang: [],
  }
}
