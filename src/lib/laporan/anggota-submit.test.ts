import { describe, expect, it } from 'vitest'
import { ringkasAnggota } from './anggota-submit'

describe('ringkasAnggota', () => {
  it('membaca payload baru (anggota), fallback lama (anggotaKeluarga), dan mengutamakan anggota', () => {
    expect(
      ringkasAnggota({
        anggota: [
          {
            nama: 'Siti Aminah',
            nik: '3579011111111111',
            tglLahir: '1990-01-02',
            jk: 'P',
            hubKK: 'Kepala Keluarga',
            hadir: true,
            pekerjaan: 'Swasta',
          },
        ],
      }),
    ).toEqual([
      {
        nama: 'Siti Aminah',
        nik: '3579011111111111',
        tglLahir: '1990-01-02',
        jk: 'P',
        hubKK: 'Kepala Keluarga',
        hadir: true,
      },
    ])

    expect(
      ringkasAnggota({
        anggotaKeluarga: [
          { nama: 'Budi', nik: '3579022222222222', tglLahir: '2015-05-06' },
        ],
      }),
    ).toEqual([
      {
        nama: 'Budi',
        nik: '3579022222222222',
        tglLahir: '2015-05-06',
        jk: '',
        hubKK: '',
        hadir: false,
      },
    ])

    expect(
      ringkasAnggota({
        anggota: [{ nama: 'Baru' }],
        anggotaKeluarga: [{ nama: 'Lama' }],
      }).map((a) => a.nama),
    ).toEqual(['Baru'])
  })

  it('membuang baris kosong, elemen bukan objek, dan payload tidak valid', () => {
    expect(
      ringkasAnggota({
        anggota: [null, 'teks', { nama: '  ' }, { nama: 'Ani' }],
      }).map((a) => a.nama),
    ).toEqual(['Ani'])

    expect(ringkasAnggota(null)).toEqual([])
    expect(ringkasAnggota('bukan record')).toEqual([])
    expect(ringkasAnggota({ anggota: 'bukan array' })).toEqual([])
  })

  it('memperlakukan hadir yang hilang atau bukan boolean true sebagai tidak hadir', () => {
    expect(
      ringkasAnggota({
        anggota: [
          { nama: 'Lama' },
          { nama: 'Tidak valid', hadir: 'true' },
          { nama: 'Hadir', hadir: true },
        ],
      }).map(({ nama, hadir }) => [nama, hadir]),
    ).toEqual([
      ['Lama', false],
      ['Tidak valid', false],
      ['Hadir', true],
    ])
  })
})
