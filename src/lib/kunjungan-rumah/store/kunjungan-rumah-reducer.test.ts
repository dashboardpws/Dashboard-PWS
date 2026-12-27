import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  initialKunjunganRumahState,
  kunjunganRumahReducer,
  penilaianPrefill,
} from './kunjungan-rumah-reducer'
import type { KunjunganRumahState } from './kunjungan-rumah-reducer'
import type {
  AnggotaKeluarga,
  PenilaianForm,
} from '@/lib/kunjungan-rumah/models'
import { KUNJUNGAN_RUMAH_SCHEMA_VERSION } from '@/lib/kunjungan-rumah/types'
import type { KunjunganRumahRecord } from '@/lib/kunjungan-rumah/types'
import type { SasaranSuggestion } from '@/lib/kunjungan-rumah/sasaran/warga-row'
import { createDefaultKunjunganRumahTemplates } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'

const templates = createDefaultKunjunganRumahTemplates()

// Disalin eksplisit (tidak diimpor) agar perubahan daftar kunci TBC di reducer terdeteksi.
const KUNCI_TBC = [
  'tglDiagnosa',
  'tempatDiagnosa',
  'periksaTgl',
  'tempatPeriksa',
  'namaPmo',
  'kontakEratJenis',
  'adaObat',
  'minum24',
  'ingatPeriksa',
  'batukTerus',
  'demam',
  'bbTurun',
]

const anggota: AnggotaKeluarga = {
  id: 'a1',
  nama: 'Budi Setiawan',
  nik: '3579015202800001',
  tglLahir: '1980-02-15',
  jk: 'L',
  hubKK: 'Anak',
  statusKawin: 'Kawin',
  pendidikan: 'SMA',
  pekerjaan: 'Buruh',
  hadir: false,
}

const anggotaLain: AnggotaKeluarga = {
  ...anggota,
  id: 'a2',
  nama: 'Siti Rahmawati',
  nik: '3579016202900002',
  tglLahir: '1990-02-16',
  jk: 'P',
}

function penilaian(partial: Partial<PenilaianForm> = {}): PenilaianForm {
  return {
    id: 'p1',
    anggotaId: 'a1',
    sasaran: 'dewasa',
    values: {},
    checks: {},
    prioritas: [],
    ...partial,
  }
}

function suggestion(
  partial: Partial<SasaranSuggestion> = {},
): SasaranSuggestion {
  return {
    rawId: '9000000000000001',
    nik: '3579015202800001',
    namaArt: 'Budi Setiawan',
    namaKk: 'Bpk. Salim',
    hubunganKeluarga: 'Kepala Keluarga',
    tglLahir: '1980-02-15',
    jenisKelamin: 'laki-laki',
    statusKawin: 'kawin',
    agama: null,
    pendidikan: 'SLTA/Sederajat',
    pekerjaan: null,
    alamat: 'Jl. Ngemplakrejo gg. III no. 12',
    rt: '003',
    rw: '005',
    kecamatan: 'Trajeng',
    kelurahan: 'Ngemplakrejo',
    kabKota: 'Kota Pasuruan',
    provinsi: 'Jawa Timur',
    ...partial,
  }
}

function stateDenganIsi(): KunjunganRumahState {
  const dasar = initialKunjunganRumahState()
  return {
    ...dasar,
    info: { ...dasar.info, namaKK: 'Bpk. Salim', nik: '3579015202800001' },
    anggota: [anggota],
    penilaian: [penilaian()],
  }
}

beforeEach(() => {
  // Kunci tanggal lokal agar hitungan umur deterministik di semua zona waktu.
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 1, 14))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('cascade hapus anggota', () => {
  it('REMOVE_ANGGOTA menghapus penilaian aktif dan cache milik anggota itu saja', () => {
    const state: KunjunganRumahState = {
      ...stateDenganIsi(),
      anggota: [anggota, anggotaLain],
      penilaian: [
        penilaian({ id: 'p1', anggotaId: 'a1' }),
        penilaian({ id: 'p2', anggotaId: 'a2' }),
      ],
      penilaianTersimpan: [
        penilaian({ id: 'c1', anggotaId: 'a1', sasaran: 'ibu-hamil' }),
        penilaian({ id: 'c2', anggotaId: 'a2', sasaran: 'ibu-hamil' }),
      ],
    }

    const sesudah = kunjunganRumahReducer(state, {
      type: 'REMOVE_ANGGOTA',
      id: 'a1',
    })

    expect(sesudah.anggota.map((a) => a.id)).toEqual(['a2'])
    expect(sesudah.penilaian.map((p) => p.id)).toEqual(['p2'])
    expect(sesudah.penilaianTersimpan.map((p) => p.id)).toEqual(['c2'])
  })
})

describe('kehadiran anggota', () => {
  it('mengubah kehadiran hanya pada anggota dengan id yang dipilih', () => {
    const state: KunjunganRumahState = {
      ...stateDenganIsi(),
      anggota: [anggota, anggotaLain],
    }

    const sesudah = kunjunganRumahReducer(state, {
      type: 'SET_ANGGOTA_HADIR',
      id: 'a2',
      hadir: true,
    })

    expect(sesudah.anggota.map((m) => m.hadir)).toEqual([false, true])
    expect(sesudah.penilaian).toEqual(state.penilaian)
  })
})

describe('ADD_PENILAIAN dan penilaianPrefill', () => {
  it('ADD_PENILAIAN menerapkan prioritasDefault template dan prefill identitas anggota', () => {
    const state: KunjunganRumahState = {
      ...initialKunjunganRumahState(),
      anggota: [anggotaLain],
    }

    const sesudah = kunjunganRumahReducer(state, {
      type: 'ADD_PENILAIAN',
      anggotaId: 'a2',
      sasaran: 'ibu-hamil',
      templates,
    })

    const baru = sesudah.penilaian[0]!
    expect(baru.prioritas).toEqual(['Bumil Risti'])
    expect(baru.values).toMatchObject({
      nama: 'Siti Rahmawati',
      umur: '35',
    })
  })

  it('penilaianPrefill menghitung batas ulang tahun dan mengabaikan tanggal tidak valid atau masa depan', () => {
    expect(penilaianPrefill(anggotaLain, 'ibu-hamil', templates).umur).toBe(
      '35',
    )

    vi.setSystemTime(new Date(2026, 1, 16))
    expect(penilaianPrefill(anggotaLain, 'ibu-hamil', templates).umur).toBe(
      '36',
    )

    expect(
      penilaianPrefill(
        { ...anggota, tglLahir: 'bukan tanggal' },
        'ibu-hamil',
        templates,
      ).umur,
    ).toBeUndefined()
    expect(
      penilaianPrefill(
        { ...anggota, tglLahir: '2030-01-01' },
        'ibu-hamil',
        templates,
      ).umur,
    ).toBeUndefined()

    const dewasa = penilaianPrefill(anggota, 'dewasa', templates)
    expect(dewasa).toMatchObject({
      nama: 'Budi Setiawan',
      tglLahir: '1980-02-15',
      jk: 'L',
    })
    expect(dewasa.tempatLahir).toBeUndefined()
    expect(dewasa.riwayatKeluarga).toBeUndefined()
  })

  it('UPDATE_ANGGOTA menyelaraskan nama, tanggal lahir, umur, dan jenis kelamin ke penilaian terkait', () => {
    const awal: KunjunganRumahState = {
      ...initialKunjunganRumahState(),
      anggota: [anggota],
      penilaian: [
        penilaian({
          id: 'p-remaja',
          anggotaId: 'a1',
          sasaran: 'remaja',
          values: { nama: 'Lama', tglLahir: '2010-01-01', jk: 'L' },
        }),
      ],
      penilaianTersimpan: [
        penilaian({
          id: 'p-bumil',
          anggotaId: 'a1',
          sasaran: 'ibu-hamil',
          values: { nama: 'Lama', umur: '16' },
        }),
      ],
    }

    const s1 = kunjunganRumahReducer(awal, {
      type: 'UPDATE_ANGGOTA',
      id: 'a1',
      key: 'nama',
      value: 'Rina Putri',
    })
    const s2 = kunjunganRumahReducer(s1, {
      type: 'UPDATE_ANGGOTA',
      id: 'a1',
      key: 'tglLahir',
      value: '2000-01-10',
    })
    const s3 = kunjunganRumahReducer(s2, {
      type: 'UPDATE_ANGGOTA',
      id: 'a1',
      key: 'jk',
      value: 'P',
    })

    expect(s3.penilaian[0]?.values).toMatchObject({
      nama: 'Rina Putri',
      tglLahir: '2000-01-10',
      jk: 'P',
    })
    expect(s3.penilaianTersimpan[0]?.values).toMatchObject({
      nama: 'Rina Putri',
      umur: '26',
    })
  })
})

describe('GANTI_SASARAN dan cache penilaianTersimpan', () => {
  it('memindahkan sasaran lama ke cache lalu memulihkannya utuh saat dipilih kembali', () => {
    const state: KunjunganRumahState = {
      ...stateDenganIsi(),
      penilaian: [
        penilaian({
          values: { nama: 'Budi Setiawan', keluhan: 'batuk' },
          checks: { bahaBatuk: true },
          prioritas: ['Hipertensi'],
        }),
      ],
    }

    const keHamil = kunjunganRumahReducer(state, {
      type: 'GANTI_SASARAN',
      anggotaId: 'a1',
      sasaran: 'ibu-hamil',
      templates,
    })
    expect(keHamil.penilaian[0]).toMatchObject({
      sasaran: 'ibu-hamil',
      prioritas: ['Bumil Risti'],
      values: { nama: 'Budi Setiawan' },
    })
    expect(keHamil.penilaianTersimpan.map((p) => p.sasaran)).toEqual(['dewasa'])

    const balik = kunjunganRumahReducer(keHamil, {
      type: 'GANTI_SASARAN',
      anggotaId: 'a1',
      sasaran: 'dewasa',
      templates,
    })
    expect(balik.penilaian[0]).toMatchObject({
      sasaran: 'dewasa',
      values: { nama: 'Budi Setiawan', keluhan: 'batuk' },
      checks: { bahaBatuk: true },
      prioritas: ['Hipertensi'],
    })
    expect(balik.penilaianTersimpan.map((p) => p.sasaran)).toEqual([
      'ibu-hamil',
    ])
  })

  it('REMOVE_PENILAIAN menghapus cache sasaran yang sama tapi mempertahankan cache sasaran lain', () => {
    const state: KunjunganRumahState = {
      ...stateDenganIsi(),
      penilaianTersimpan: [
        penilaian({ id: 'c-dewasa', sasaran: 'dewasa' }),
        penilaian({ id: 'c-hamil', sasaran: 'ibu-hamil' }),
      ],
    }

    const sesudah = kunjunganRumahReducer(state, {
      type: 'REMOVE_PENILAIAN',
      id: 'p1',
    })

    expect(sesudah.penilaian).toEqual([])
    expect(sesudah.penilaianTersimpan.map((p) => p.sasaran)).toEqual([
      'ibu-hamil',
    ])
  })
})

describe('TOGGLE_PRIORITAS', () => {
  const penilaianTb = (id: string) =>
    penilaian({
      id,
      prioritas: ['TB', 'Hipertensi'],
      values: Object.fromEntries(KUNCI_TBC.map((k) => [k, 'isi'])),
      checks: Object.fromEntries(KUNCI_TBC.map((k) => [k, true])),
    })

  it('mematikan TB mengosongkan seluruh kunci TBC hanya pada penilaian target', () => {
    const state: KunjunganRumahState = {
      ...stateDenganIsi(),
      penilaian: [penilaianTb('p1'), penilaianTb('p2')],
    }

    const sesudah = kunjunganRumahReducer(state, {
      type: 'TOGGLE_PRIORITAS',
      id: 'p1',
      prio: 'TB',
    })

    const p1 = sesudah.penilaian[0]!
    expect(p1.prioritas).toEqual(['Hipertensi'])
    for (const kunci of KUNCI_TBC) {
      expect(p1.values[kunci], `values.${kunci}`).toBe('')
      expect(p1.checks[kunci], `checks.${kunci}`).toBe(false)
    }

    const p2 = sesudah.penilaian[1]!
    expect(p2.prioritas).toEqual(['TB', 'Hipertensi'])
    expect(p2.values.demam).toBe('isi')
    expect(p2.checks.demam).toBe(true)
  })

  it('mematikan prioritas selain TB tidak membersihkan kunci TBC', () => {
    const state: KunjunganRumahState = {
      ...stateDenganIsi(),
      penilaian: [penilaianTb('p1')],
    }

    const sesudah = kunjunganRumahReducer(state, {
      type: 'TOGGLE_PRIORITAS',
      id: 'p1',
      prio: 'Hipertensi',
    })

    const p = sesudah.penilaian[0]!
    expect(p.prioritas).toEqual(['TB'])
    expect(p.values.tglDiagnosa).toBe('isi')
    expect(p.checks.demam).toBe(true)
  })
})

describe('APPLY_SASARAN dan ISI_ANGGOTA_KELUARGA', () => {
  it('APPLY_SASARAN menimpa nik/namaKK/rt/rw, menjaga koreksi staf di kolom lain, dan menghapus invalid', () => {
    const dasar = initialKunjunganRumahState()
    const state: KunjunganRumahState = {
      ...dasar,
      info: {
        ...dasar.info,
        nik: '3575',
        namaKK: 'Ketikan Parsial',
        alamat: 'Alamat dikoreksi staf',
        rt: 'lama',
        rw: 'lama',
      },
      invalid: { nik: true, posyandu: true },
    }

    const sesudah = kunjunganRumahReducer(state, {
      type: 'APPLY_SASARAN',
      row: suggestion(),
    })

    expect(sesudah.info).toMatchObject({
      nik: suggestion().nik,
      namaKK: suggestion().namaKk,
      rt: '003',
      rw: '005',
      alamat: 'Alamat dikoreksi staf',
      kelurahan: 'Ngemplakrejo',
    })
    expect(sesudah.invalid).toEqual({})
  })

  it('APPLY_SASARAN menggabung anggota dengan NIK sama dan selalu menambah baris baru jika NIK kosong', () => {
    const gabung = kunjunganRumahReducer(stateDenganIsi(), {
      type: 'APPLY_SASARAN',
      row: suggestion(),
    })
    expect(gabung.anggota).toHaveLength(1)
    expect(gabung.anggota[0]).toMatchObject({
      id: 'a1',
      hubKK: 'Kepala Keluarga',
      pendidikan: 'SMA',
    })

    const tanpaNik1 = kunjunganRumahReducer(gabung, {
      type: 'APPLY_SASARAN',
      row: suggestion({ nik: '' }),
    })
    const tanpaNik2 = kunjunganRumahReducer(tanpaNik1, {
      type: 'APPLY_SASARAN',
      row: suggestion({ nik: '' }),
    })
    expect(tanpaNik2.anggota).toHaveLength(3)
  })

  it('ISI_ANGGOTA_KELUARGA mendeduplikasi baris tanpa NIK per tanggal lahir dan mempertahankan anggota manual', () => {
    const state: KunjunganRumahState = {
      ...stateDenganIsi(),
      penilaianTersimpan: [penilaian({ id: 'c1' })],
    }

    const sesudah = kunjunganRumahReducer(state, {
      type: 'ISI_ANGGOTA_KELUARGA',
      rows: [
        suggestion({
          nik: '',
          namaArt: 'Sari',
          tglLahir: '1980-02-15',
          rawId: 'a',
        }),
        suggestion({
          nik: '',
          namaArt: 'Sari',
          tglLahir: '1980-02-15',
          rawId: 'a2',
        }),
        suggestion({
          nik: '',
          namaArt: 'Sari',
          tglLahir: '2005-08-20',
          rawId: 'b',
        }),
      ],
    })

    expect(sesudah.anggota.map((a) => [a.nama, a.tglLahir])).toEqual([
      ['Sari', '1980-02-15'],
      ['Sari', '2005-08-20'],
      ['Budi Setiawan', '1980-02-15'],
    ])
    expect(sesudah.penilaian).toEqual([])
    expect(sesudah.penilaianTersimpan).toEqual([])
    expect(sesudah.masalah).toEqual([])
  })

  it('ISI_ANGGOTA_KELUARGA mengabaikan hasil kosong agar anggota lama tidak hilang', () => {
    const state = stateDenganIsi()
    const sesudah = kunjunganRumahReducer(state, {
      type: 'ISI_ANGGOTA_KELUARGA',
      rows: [],
    })
    expect(sesudah).toBe(state)
  })
})

describe('LOAD_RECORD', () => {
  const recordUji = (): KunjunganRumahRecord => ({
    id: 'rec-1',
    schemaVersion: KUNJUNGAN_RUMAH_SCHEMA_VERSION,
    clientId: 'rec-1',
    syncedAt: null,
    waktuSimpan: '2026-02-14T09:00:00.000Z',
    info: { ...initialKunjunganRumahState().info, namaKK: 'Bpk. Salim' },
    sanitasi: { ...initialKunjunganRumahState().sanitasi, jkn: true },
    anggota: [anggota],
    penilaian: [
      penilaian({ values: { a: '1' }, checks: { b: true }, prioritas: ['TB'] }),
    ],
    masalah: [],
    hasil: 'Kontrol ulang',
    jadwal: '2026-03-01',
    ttd: 'Siti Aminah',
    fotos: [],
  })

  it('menyalin objek bersarang agar edit form tidak memutasi record asal dan memberi fallback tambahan kosong', () => {
    const asli: KunjunganRumahRecord = {
      ...recordUji(),
      tambahan: { 'catatanTambahan::catatan': 'sudah dicek' },
    }
    const sesudah = kunjunganRumahReducer(initialKunjunganRumahState(), {
      type: 'LOAD_RECORD',
      record: asli,
    })

    expect(sesudah.info).not.toBe(asli.info)
    expect(sesudah.anggota[0]).not.toBe(asli.anggota[0])
    expect(sesudah.penilaian[0]).not.toBe(asli.penilaian[0])
    expect(sesudah.penilaian[0]!.values).not.toBe(asli.penilaian[0]!.values)
    expect(sesudah.penilaian[0]!.checks).not.toBe(asli.penilaian[0]!.checks)
    expect(sesudah.penilaian[0]!.prioritas).not.toBe(
      asli.penilaian[0]!.prioritas,
    )
    expect(sesudah.tambahan).toEqual(asli.tambahan)
    expect(sesudah.tambahan).not.toBe(asli.tambahan)

    const tanpaTambahan = kunjunganRumahReducer(initialKunjunganRumahState(), {
      type: 'LOAD_RECORD',
      record: recordUji(),
    })
    expect(tanpaTambahan.tambahan).toEqual({})
  })
})

describe('sinkronisasi masalah terhadap anggota dan info keluarga', () => {
  it('PILIH_ANGGOTA_MASALAH mengisi identitas sekaligus dan mengosongkannya saat pilihan dibatalkan', () => {
    const dasar = initialKunjunganRumahState()
    const awal: KunjunganRumahState = {
      ...dasar,
      info: { ...dasar.info, alamat: 'Jl. Melati 1', hpKK: '081234' },
      anggota: [anggota],
      masalah: [
        {
          id: 'm1',
          anggotaId: '',
          nama: '',
          nik: '',
          tglLahir: '',
          alamat: '',
          telepon: '',
          masalah: 'Hipertensi',
          tindakLanjut: '',
        },
      ],
    }

    const terpilih = kunjunganRumahReducer(awal, {
      type: 'PILIH_ANGGOTA_MASALAH',
      id: 'm1',
      anggotaId: 'a1',
    })
    expect(terpilih.masalah[0]).toMatchObject({
      anggotaId: 'a1',
      nama: anggota.nama,
      nik: anggota.nik,
      tglLahir: anggota.tglLahir,
      alamat: 'Jl. Melati 1',
      telepon: '081234',
      masalah: 'Hipertensi',
    })

    const kosong = kunjunganRumahReducer(terpilih, {
      type: 'PILIH_ANGGOTA_MASALAH',
      id: 'm1',
      anggotaId: '',
    })
    expect(kosong.masalah[0]).toMatchObject({
      anggotaId: '',
      nama: '',
      nik: '',
      tglLahir: '',
      alamat: '',
      telepon: '',
      masalah: 'Hipertensi',
    })
  })

  it('UPDATE_ANGGOTA dan SET_FIELD menyelaraskan masalah yang terikat secara atomik', () => {
    const dasar = initialKunjunganRumahState()
    const awal: KunjunganRumahState = {
      ...dasar,
      info: { ...dasar.info, alamat: 'Jl. Lama', hpKK: '0811' },
      anggota: [anggota],
      masalah: [
        {
          id: 'm1',
          anggotaId: 'a1',
          nama: anggota.nama,
          nik: anggota.nik,
          tglLahir: anggota.tglLahir,
          alamat: 'Jl. Lama',
          telepon: '0811',
          masalah: 'Batuk',
          tindakLanjut: '',
        },
      ],
    }

    let state = kunjunganRumahReducer(awal, {
      type: 'UPDATE_ANGGOTA',
      id: 'a1',
      key: 'nik',
      value: '3579015202809999',
    })
    state = kunjunganRumahReducer(state, {
      type: 'UPDATE_ANGGOTA',
      id: 'a1',
      key: 'tglLahir',
      value: '1981-03-20',
    })
    state = kunjunganRumahReducer(state, {
      type: 'UPDATE_ANGGOTA',
      id: 'a1',
      key: 'nama',
      value: 'Budi Baru',
    })
    state = kunjunganRumahReducer(state, {
      type: 'SET_FIELD',
      key: 'alamat',
      value: 'Jl. Baru',
    })
    state = kunjunganRumahReducer(state, {
      type: 'SET_FIELD',
      key: 'hpKK',
      value: '0822',
    })

    expect(state.masalah[0]).toMatchObject({
      nama: 'Budi Baru',
      nik: '3579015202809999',
      tglLahir: '1981-03-20',
      alamat: 'Jl. Baru',
      telepon: '0822',
    })
  })
})
