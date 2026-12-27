import { describe, expect, it } from 'vitest'
import { sanitizeRecord } from './types'

describe('sanitizeRecord', () => {
  it('membaca hadir yang hilang sebagai false dan mempertahankan nilai boolean', () => {
    const rec = sanitizeRecord({
      id: 'r-hadir',
      waktuSimpan: '2026-01-01T00:00:00.000Z',
      info: {},
      anggota: [{ id: 'lama' }, { id: 'hadir', hadir: true }],
    })

    expect(rec?.anggota.map((m) => m.hadir)).toEqual([false, true])
  })

  it('mengisi default field yang hilang dari record versi lama', () => {
    const rec = sanitizeRecord({
      id: 'r1',
      waktuSimpan: '2026-01-01T00:00:00.000Z',
      info: {
        tglPengumpulan: '2026-03-03',
        posyandu: 'Melati 1',
        kelurahan: 'Trajeng',
      },
      anggota: [],
      penilaian: [
        {
          id: 'p1',
          anggotaId: 'a1',
          sasaran: 'dewasa',
          values: { merokok: 'Pasif' },
        },
      ],
      masalah: [],
    })
    expect(rec).not.toBeNull()
    expect(rec!.fotos).toEqual([])
    expect(rec!.penilaian[0]).toMatchObject({ prioritas: [], checks: {} })
    expect(rec!.sanitasi).toMatchObject({ jkn: false, ventilasi: false })
    expect(rec!.info.kecamatan).toBe('')
    expect(rec!.hasil).toBe('')
    expect(rec!.clientId).toBe('')
  })

  it('mengembalikan null untuk record korup atau tanpa field wajib', () => {
    expect(sanitizeRecord(null)).toBeNull()
    expect(sanitizeRecord('x')).toBeNull()
    expect(sanitizeRecord({})).toBeNull()
    expect(sanitizeRecord({ id: 'r', info: {} })).toBeNull()
  })

  it('membuang entri penilaian non-objek/sasaran tak dikenal dan menyaring tipe bersarang', () => {
    const rec = sanitizeRecord({
      id: 'r3',
      waktuSimpan: '2026-01-01T00:00:00.000Z',
      info: {},
      penilaian: [
        'garbage',
        42,
        ['bukan', 'objek'],
        { id: 'liar', sasaran: 'tidak-ada' },
        {
          id: 'valid',
          sasaran: 'dewasa',
          values: { teks: 'simpan', angka: 123 },
          checks: { benar: true, salah: 'true' },
          prioritas: ['TB', 42, 'DM'],
        },
      ],
    })
    expect(rec!.penilaian).toEqual([
      expect.objectContaining({
        id: 'valid',
        values: { teks: 'simpan' },
        checks: { benar: true },
        prioritas: ['TB', 'DM'],
      }),
    ])
  })
})
