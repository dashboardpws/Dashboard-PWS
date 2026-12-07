import { describe, expect, it } from 'vitest'
import {
  ageOn,
  computeRekap,
  kaderNameOf,
  mingguKe,
  sasaranGroup,
} from './rekap-kunjungan-rumah'
import type { KunjunganRumahRecord } from '@/lib/kunjungan-rumah/types'
import type {
  AnggotaKeluarga,
  KeluargaInfo,
  PenilaianForm,
  Sanitasi,
} from '@/lib/kunjungan-rumah/models'
import type { SasaranKey } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-form'
import { createDefaultKunjunganRumahTemplates } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'
import type { Staff } from '@/lib/petugas/staff'

function makeRecord(over: {
  id?: string
  tgl: string
  ttd?: string
  info?: Partial<KeluargaInfo>
  sanitasi?: Partial<Sanitasi>
  anggota?: AnggotaKeluarga[]
  penilaian?: PenilaianForm[]
}): KunjunganRumahRecord {
  return {
    id: over.id ?? 'r1',
    schemaVersion: 17,
    clientId: 'c1',
    syncedAt: null,
    waktuSimpan: '2026-03-02T01:00:00.000Z',
    info: {
      tglPengumpulan: over.tgl,
      posyandu: 'Melati 1',
      kelurahan: 'Trajeng',
      kecamatan: '',
      kabKota: '',
      provinsi: '',
      puskesmas: '',
      pustu: '',
      namaKK: 'KK',
      alamat: '',
      hpKK: '',
      ...over.info,
      nik: over.info?.nik ?? '3579015202800001',
      petugasId: over.info?.petugasId ?? 'sv1',
      petugasNama: over.info?.petugasNama ?? 'Siti Aminah',
    },
    sanitasi: {
      jkn: false,
      airBersih: false,
      jenisAir: '',
      jamban: false,
      jambanSaniter: '',
      jenisSumberAir: '',
      ventilasi: false,
      odgj: false,
      tbc: false,
      hipertensi: false,
      dm: false,
      ...over.sanitasi,
    },
    anggota: over.anggota ?? [],
    penilaian: over.penilaian ?? [],
    masalah: [],
    hasil: 'Selesai — sehat / terkendali',
    jadwal: '',
    ttd: over.ttd ?? '',
    fotos: [],
  }
}

const penilaian = (
  anggotaId: string,
  sasaran: SasaranKey,
  values: Record<string, string> = {},
  checks: Record<string, boolean> = {},
  prioritas: string[] = [],
): PenilaianForm => ({
  id: `p-${anggotaId}-${sasaran}`,
  anggotaId,
  sasaran,
  values,
  checks,
  prioritas,
})

const anggota = (id: string, tglLahir: string): AnggotaKeluarga => ({
  id,
  nama: id,
  nik: '1'.repeat(16),
  tglLahir,
  jk: 'P',
  hubKK: '',
  statusKawin: '',
  pendidikan: '',
  pekerjaan: '',
})

const staff = (nama: string, kel: string, posy: string): Staff => ({
  nama,
  kel,
  posy,
  hp: '',
  username: nama.toLowerCase(),
  on: true,
})

describe('helper rekap', () => {
  it('mingguKe memetakan tanggal ke minggu 1-5', () => {
    expect([
      mingguKe('2026-03-01'),
      mingguKe('2026-03-07'),
      mingguKe('2026-03-08'),
      mingguKe('2026-03-30'),
    ]).toEqual([1, 1, 2, 5])
  })

  it('ageOn menghitung batas ulang tahun dan menolak format salah', () => {
    expect(ageOn('2010-03-10', '2026-03-01')).toBe(15)
    expect(ageOn('2020-03-01', '2026-03-01')).toBe(6)
    expect(ageOn('bukan-date', '2026-03-01')).toBeNull()
  })

  it('sasaranGroup mengelompokkan tbc lewat batas umur dengan default produktif', () => {
    expect(sasaranGroup({ sasaran: 'tbc' }, 5)).toBe('bayiApras')
    expect(sasaranGroup({ sasaran: 'tbc' }, 18)).toBe('sekolahRemaja')
    expect(sasaranGroup({ sasaran: 'tbc' }, 59)).toBe('produktif')
    expect(sasaranGroup({ sasaran: 'tbc' }, 60)).toBe('lansia')
    expect(sasaranGroup({ sasaran: 'tbc' }, null)).toBe('produktif')
  })

  it('kaderNameOf mengutamakan tanda tangan lalu fallback posyandu+kelurahan', () => {
    const daftar = [staff('Siti Aminah', 'Trajeng', 'Melati 1')]
    expect(
      kaderNameOf(
        makeRecord({ tgl: '2026-03-02', ttd: 'Siti Aminah' }),
        daftar,
      ),
    ).toBe('Siti Aminah')
    expect(
      kaderNameOf(
        makeRecord({
          tgl: '2026-03-02',
          info: { posyandu: 'Melati 1', kelurahan: 'Trajeng' },
        }),
        daftar,
      ),
    ).toBe('Siti Aminah')
    expect(
      kaderNameOf(
        makeRecord({
          tgl: '2026-03-02',
          info: { posyandu: 'Kenanga', kelurahan: 'Tambaan' },
        }),
        daftar,
      ),
    ).toBeUndefined()
  })
})

describe('computeRekap', () => {
  const templates = createDefaultKunjunganRumahTemplates()
  const opts = { month: '2026-03', ref: '2026-03-01' }

  it('menghitung keluarga per minggu dan mengelompokkan sasaran termasuk tbc via umur', () => {
    const res = computeRekap(
      [
        makeRecord({
          id: 'x1',
          tgl: '2026-03-03',
          anggota: [anggota('a1', '1975-05-01')],
          penilaian: [penilaian('a1', 'tbc'), penilaian('a2', 'remaja')],
        }),
        makeRecord({
          id: 'x2',
          tgl: '2026-03-05',
          penilaian: [penilaian('a1', 'lansia')],
        }),
      ],
      templates,
      opts,
    )
    expect(res.rows[0]!.minggu).toBe(1)
    expect(res.rows[0]!.auto.keluarga).toBe(2)
    expect(res.rows[0]!.auto.sasaran).toMatchObject({
      produktif: 1,
      sekolahRemaja: 1,
      lansia: 1,
    })
  })

  it('menghitung tanda bahaya dan status akses pelayanan kelompok ibu', () => {
    const res = computeRekap(
      [
        makeRecord({
          id: 'r1',
          tgl: '2026-03-03',
          penilaian: [
            penilaian('a1', 'ibu-hamil', {}, { demam: true }),
            penilaian('a2', 'ibu-hamil', { k1Tanggal: '2026-02-01' }),
          ],
        }),
      ],
      templates,
      opts,
    )
    expect(res.rows[0]!.auto.masalahIbuTandaBahaya).toBe(1)
    expect(res.rows[0]!.auto.masalahIbuTidakAkses).toBe(1)
  })

  it('menghitung gejala TBC dari prioritas TB, sasaran legacy tbc, dan sanitasi keluarga', () => {
    const res = computeRekap(
      [
        makeRecord({
          id: 'r1',
          tgl: '2026-03-03',
          penilaian: [
            penilaian('a1', 'dewasa', {}, { batukTerus: true }, ['TB']),
            penilaian('a2', 'tbc', {}, { batukTerus: true }),
          ],
        }),
        makeRecord({
          id: 'r2',
          tgl: '2026-03-04',
          sanitasi: { tbc: true },
          penilaian: [penilaian('a1', 'dewasa')],
        }),
      ],
      templates,
      opts,
    )
    expect(res.rows[0]!.auto.masalahDewasaBergejalaTbc).toBe(3)
  })

  it('menghitung tidak minum obat teratur (PTM & prioritas TB) serta edukasi/lapor nakes', () => {
    const res = computeRekap(
      [
        makeRecord({
          tgl: '2026-03-03',
          penilaian: [
            penilaian(
              'a1',
              'dewasa',
              {
                edukasiNakesTanggal: '2026-03-03',
                laporNakesTanggal: '2026-03-03',
              },
              { tdAdaObat: true, tdMinum24: false },
            ),
            penilaian(
              'a2',
              'lansia',
              { edukasiNakesMateri: 'Gizi' },
              { adaObat: true, minum24: false },
              ['TB'],
            ),
          ],
        }),
      ],
      templates,
      opts,
    )
    expect(res.rows[0]!.auto).toMatchObject({
      masalahDewasaTidakMinumObat: 2,
      tindakEdukasi: 2,
      tindakLaporNakes: 1,
    })
  })

  it('menyaring berdasarkan bulan, kelurahan, posyandu, dan kader', () => {
    const daftarStaff = [
      staff('Siti Aminah', 'Trajeng', 'Melati 1'),
      staff('Budi', 'Tambaan', 'Mawar 2'),
    ]
    const records = [
      makeRecord({
        id: 't1',
        tgl: '2026-03-03',
        ttd: 'Siti Aminah',
        info: { posyandu: 'Melati 1', kelurahan: 'Trajeng' },
        penilaian: [penilaian('a1', 'ibu-hamil')],
      }),
      makeRecord({
        id: 'm1',
        tgl: '2026-03-03',
        ttd: 'Budi',
        info: { posyandu: 'Mawar 2', kelurahan: 'Tambaan' },
        penilaian: [penilaian('a1', 'remaja')],
      }),
      makeRecord({
        id: 'feb',
        tgl: '2026-02-03',
        penilaian: [penilaian('a1', 'lansia')],
      }),
    ]

    expect(
      computeRekap(records, templates, {
        ...opts,
        kader: 'Siti Aminah',
        staff: daftarStaff,
      }).rows[0]!.auto.sasaran.ibuHamil,
    ).toBe(1)
    expect(
      computeRekap(records, templates, { ...opts, kel: 'Tambaan' }).rows[0]!
        .auto.sasaran.sekolahRemaja,
    ).toBe(1)
    expect(
      computeRekap(records, templates, { ...opts, posy: 'Melati 1' }).rows[0]!
        .auto.keluarga,
    ).toBe(1)
    expect(computeRekap([records[2]!], templates, opts).rows).toHaveLength(0)
  })
})
