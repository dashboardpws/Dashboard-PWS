import { describe, expect, it } from 'vitest'
import { deriveJadwal, keVisitRecord } from './sumber-warning'
import type { VisitLike } from './sumber-warning'

const KONTROL = 'Kontrol ulang'
const SEHAT = 'Selesai - sehat / terkendali'
const RUJUK = 'Rujuk ke Puskesmas'

const visit = (
  s: Partial<VisitLike> & { id: string; nik?: string },
): VisitLike => ({
  nik: s.nik ?? '3501010101010001',
  nama: 'Budi Santoso',
  kelurahan: 'Trajeng',
  tanggal: '2026-10-01',
  hasil: KONTROL,
  jadwal: '2026-10-15',
  ...s,
})

describe('keVisitRecord', () => {
  it('membaca payload dan mengutamakan tglPengumpulan daripada waktuSimpan UTC', () => {
    const [v] = keVisitRecord([
      {
        id: 'r1',
        waktuSimpan: '2026-10-01T23:30:00.000Z',
        info: {
          nik: '3501010101010001',
          namaKK: 'Budi Santoso',
          kelurahan: 'Trajeng',
          tglPengumpulan: '2026-09-30',
        },
        hasil: KONTROL,
        jadwal: '2026-10-15',
      },
    ])
    expect(v).toMatchObject({
      id: 'r1',
      nik: '3501010101010001',
      tanggal: '2026-09-30',
      jadwal: '2026-10-15',
      waktuSimpan: '2026-10-01T23:30:00.000Z',
    })
  })

  it('membuang tanggal non-ISO, mengubah nik kosong menjadi null, dan melewati record tanpa id', () => {
    const hasil = keVisitRecord([
      { id: 'r1', info: { tglPengumpulan: '01/10/2026', namaKK: 'Tanpa NIK' } },
      { info: { nik: '1' } },
      null,
      'bukan objek',
    ])
    expect(hasil).toHaveLength(1)
    expect(hasil[0]).toMatchObject({ id: 'r1', nik: null, tanggal: '' })
  })
})

describe('deriveJadwal', () => {
  it('hanya mengeluarkan hasil butuh jadwal ulang, mempertahankan jadwal lewat, dan membuang tanpa NIK', () => {
    const list = deriveJadwal([
      visit({ id: 'a', nik: '1', hasil: KONTROL, jadwal: '2026-09-01' }),
      visit({ id: 'b', nik: '2', hasil: RUJUK }),
      visit({ id: 'c', nik: '3', hasil: SEHAT }),
      visit({ id: 'd', nik: '' }),
    ])
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({
      nik: '1',
      tanggal: '2026-09-01',
      status: 'terjadwal',
    })
  })

  it('kunjungan terbaru menimpa jadwal lama atau membatalkannya bila sudah selesai', () => {
    const diganti = deriveJadwal([
      visit({
        id: 'lama',
        nik: '1',
        tanggal: '2026-09-01',
        jadwal: '2026-09-20',
      }),
      visit({
        id: 'baru',
        nik: '1',
        tanggal: '2026-10-05',
        jadwal: '2026-11-02',
      }),
    ])
    expect(diganti).toHaveLength(1)
    expect(diganti[0]?.tanggal).toBe('2026-11-02')

    const ditutup = deriveJadwal([
      visit({
        id: 'lama',
        nik: '1',
        tanggal: '2026-09-01',
        hasil: KONTROL,
        jadwal: '2026-09-20',
      }),
      visit({
        id: 'baru',
        nik: '1',
        tanggal: '2026-10-05',
        hasil: SEHAT,
        jadwal: '',
      }),
    ])
    expect(ditutup).toEqual([])
  })

  it('waktuSimpan menentukan kunjungan terbaru pada tanggal yang sama tanpa bergantung urutan', () => {
    const lama = visit({
      id: 'lama',
      nik: '1',
      hasil: KONTROL,
      waktuSimpan: '2026-10-01T08:00:00.000Z',
    })
    const baru = visit({
      id: 'baru',
      nik: '1',
      hasil: SEHAT,
      jadwal: '',
      waktuSimpan: '2026-10-01T09:00:00.000Z',
    })
    expect(deriveJadwal([lama, baru])).toEqual([])
    expect(deriveJadwal([baru, lama])).toEqual([])
  })
})
