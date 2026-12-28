import { describe, expect, it } from 'vitest'
import {
  barisDataWargaDariForm,
  keAgama,
  keHubunganKeluarga,
  keJenisKelamin,
  kePekerjaan,
  kePendidikan,
  keStatusKawin,
  opsiHubKK,
  opsiJk,
  opsiPekerjaan,
  opsiPendidikan,
} from './warga-row'
import type { SasaranSuggestion } from './warga-row'
import type {
  AnggotaKeluarga,
  KeluargaInfo,
} from '@/lib/kunjungan-rumah/models'

const info: KeluargaInfo = {
  tglPengumpulan: '2026-09-29',
  alamat: 'Jl. Laks Martadinata',
  kelurahan: 'Ngemplakrejo',
  kecamatan: 'Panggungrejo',
  kabKota: 'KOTA PASURUAN',
  provinsi: 'JAWA TIMUR',
  hpKK: '628123456789',
  puskesmas: 'Puskesmas Trajeng',
  pustu: '',
  posyandu: 'Mawar 2',
  namaKK: 'ZULKARNAIN',
  nik: '3575021105800002',
  rt: '2',
  rw: '6',
  petugasId: '3adb89c2-b947-48d7-af70-8a5523b1e323',
  petugasNama: 'Budi Santoso',
}

const suggestion: SasaranSuggestion = {
  rawId: 'WRG-000003',
  nik: '3575021105800002',
  namaArt: 'ZULKARNAIN',
  namaKk: 'ZULKARNAIN',
  hubunganKeluarga: 'Kepala Keluarga',
  tglLahir: '1980-05-11',
  jenisKelamin: 'laki-laki',
  statusKawin: 'kawin',
  agama: 'Islam',
  pendidikan: 'Tidak/Belum Sekolah',
  pekerjaan: null,
  alamat: 'JL LAKS MARTADINATA',
  rt: '2',
  rw: '6',
  kecamatan: 'PANGGUNGREJO',
  kelurahan: 'NGEMPLAKREJO',
  kabKota: 'KOTA PASURUAN',
  provinsi: 'JAWA TIMUR',
}

const kk: AnggotaKeluarga = {
  id: 'a1',
  nama: 'ZULKARNAIN',
  nik: '3575021105800002',
  tglLahir: '1980-05-11',
  jk: 'L',
  hubKK: 'Kepala Keluarga',
  statusKawin: 'Kawin',
  pendidikan: 'Tidak sekolah',
  pekerjaan: 'Tidak bekerja',
  hadir: false,
}

describe('normalisasi enum', () => {
  it('memetakan opsi form pendek dan meneruskan label enum baku', () => {
    expect(keJenisKelamin('L')).toBe('laki-laki')
    expect(keJenisKelamin('perempuan')).toBe('perempuan')
    expect(kePekerjaan('Swasta')).toBe('SWASTA')
    expect(kePekerjaan('PNS')).toBe('PNS')
    expect(kePendidikan('SMA')).toBe('SLTA/Sederajat')
    expect(keStatusKawin('Kawin')).toBe('kawin')
    expect(keHubunganKeluarga('Orang tua')).toBe('Orang Tua')
    expect(keAgama('Islam')).toBe('Islam')
  })

  it('menolak nilai di luar enum', () => {
    expect(kePekerjaan('Belum/Tidak Bekerja')).toBeNull()
    expect(keAgama('')).toBeNull()
    expect(keHubunganKeluarga('Keponakan')).toBeNull()
  })

  it('memetakan balik label enum ke opsi select form dan mengosongkan yang tanpa padanan', () => {
    expect(opsiJk('laki-laki')).toBe('L')
    expect(opsiPekerjaan('Tidak Bekerja')).toBe('Tidak bekerja')
    expect(opsiHubKK('Kepala Keluarga')).toBe('Kepala Keluarga')
    expect(opsiPekerjaan('Nelayan')).toBe('Nelayan')
    expect(opsiPendidikan('Diploma I/II')).toBe('')
    expect(opsiPendidikan('Belum Tamat SD/Sederajat')).toBe('')
  })
})

describe('barisDataWargaDariForm', () => {
  it('menggabungkan form + import dengan prioritas form di atas import', () => {
    const { nilai, hilang } = barisDataWargaDariForm({
      info,
      anggota: [kk],
      suggestion,
    })
    expect(hilang).toEqual([])
    expect(nilai).toMatchObject({
      nik: '3575021105800002',
      nama_art: 'ZULKARNAIN',
      alamat: 'Jl. Laks Martadinata',
      pekerjaan: 'Tidak Bekerja',
      jenis_kelamin: 'laki-laki',
      status_kawin: 'kawin',
      pendidikan: 'Tidak/Belum Sekolah',
      agama: 'Islam',
      staff: '3adb89c2-b947-48d7-af70-8a5523b1e323',
      wanita_usia_hamil: false,
    })
  })

  it('mengambil rt/rw/agama dari import bila kosong di form, dan melaporkan agama saat tanpa import', () => {
    const dariImport = barisDataWargaDariForm({
      info: { ...info, rt: '', rw: '' },
      anggota: [kk],
      suggestion,
    })
    expect(dariImport.nilai).toMatchObject({ rt: '2', rw: '6' })

    const tanpaImport = barisDataWargaDariForm({
      info,
      anggota: [kk],
      suggestion: null,
    })
    expect(tanpaImport.nilai).toBeNull()
    expect(tanpaImport.hilang).toContain('agama')
  })

  it.each(['123', '', '   '])(
    'menolak NIK tidak valid (%j) sebelum kolom lain dievaluasi',
    (nik) => {
      const { nilai, hilang } = barisDataWargaDariForm({
        info: { ...info, nik },
        anggota: [],
        suggestion,
      })
      expect(nilai).toBeNull()
      expect(hilang).toEqual(['nik'])
    },
  )

  it('melaporkan anggota hilang, kolom kosong, dan nilai enum tidak dikenal', () => {
    const tanpaKk = barisDataWargaDariForm({
      info,
      anggota: [{ ...kk, nik: '3575029909900009' }],
      suggestion,
    })
    expect(tanpaKk.nilai).toBeNull()
    expect(tanpaKk.hilang).toContain('anggota')

    const tidakLengkap = barisDataWargaDariForm({
      info: { ...info, alamat: '' },
      anggota: [{ ...kk, tglLahir: '', pekerjaan: 'nelayanJV' }],
      suggestion: null,
    })
    expect(tidakLengkap.nilai).toBeNull()
    expect(tidakLengkap.hilang).toEqual(
      expect.arrayContaining(['alamat', 'tgl_lahir', 'agama', 'pekerjaan']),
    )
  })
})
