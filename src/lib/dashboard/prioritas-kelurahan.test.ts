import { describe, expect, it } from 'vitest'
import type { BarisPrioritas } from '@/lib/prioritas/prioritas'
import { hitungPrioritasKelurahan } from './prioritas-kelurahan'
import type { KunjunganPrioritas, WargaKelurahan } from './prioritas-kelurahan'

const NIK = (n: number) => String(n).padStart(16, '1')

const master: BarisPrioritas[] = [
  { id: 1, kode: 'TB', nama: 'TB', urutan: 1, aktif: true },
  {
    id: 2,
    kode: 'Bumil Risti',
    nama: 'Ibu Hamil Risiko Tinggi',
    urutan: 2,
    aktif: true,
  },
  {
    id: 3,
    kode: 'Balita Risti',
    nama: 'Balita Risiko Tinggi',
    urutan: 3,
    aktif: true,
  },
]

const warga = (
  nik: string,
  nama: string,
  kelurahan = 'Mayangan',
): WargaKelurahan => ({ nik, nama, kelurahan, ref: `ref-${nama}` })

const kunjungan = (
  nik: string,
  tanggal: string,
  prioritas: string[],
): KunjunganPrioritas => ({
  nik,
  tanggal,
  waktuSimpan: `${tanggal}T08:00:00.000Z`,
  anggota: [{ id: 'a1', nik, nama: `Warga ${nik}` }],
  penilaian: [{ anggotaId: 'a1', prioritas }],
})

const hitung = (
  wargaList: WargaKelurahan[],
  kunjunganList: KunjunganPrioritas[],
  dikunjungi: string[],
  daftarPrioritas = master,
) =>
  hitungPrioritasKelurahan({
    warga: wargaList,
    dikunjungi,
    kunjungan: kunjunganList,
    daftarPrioritas,
  })

describe('hitungPrioritasKelurahan', () => {
  it('menghitung agregasi per kelurahan, multi-prioritas, dan mengabaikan NIK luar master', () => {
    const [a, b, c, d, luar] = [NIK(1), NIK(2), NIK(3), NIK(4), NIK(9)]
    const hasil = hitung(
      [
        warga(a, 'A', 'Mayangan'),
        warga(b, 'B', 'Mayangan'),
        warga(c, 'C', 'Mayangan'),
        warga(d, 'D', 'Tambaan'),
      ],
      [
        kunjungan(a, '2026-02-01', ['TB', 'Balita Risti']),
        kunjungan(b, '2026-02-01', []),
        kunjungan(luar, '2026-02-01', ['TB']),
      ],
      [a, b, luar],
    )

    expect(hasil.map((h) => h.kelurahan)).toEqual(['Mayangan', 'Tambaan'])
    const mayangan = hasil[0]!
    expect(mayangan).toMatchObject({
      total: 3,
      dikunjungi: 2,
      belumDikunjungi: 1,
      denganPrioritas: 1,
      tanpaPrioritas: 1,
    })
    // Persen dihitung dari total warga kelurahan (1/3 = 33%), bukan dari yang dikunjungi.
    expect(mayangan.prioritas.find((r) => r.kode === 'TB')).toMatchObject({
      jumlah: 1,
      pct: 33,
    })
    expect(
      mayangan.prioritas.find((r) => r.kode === 'Balita Risti')?.jumlah,
    ).toBe(1)
    expect(hasil[1]!.belumDikunjungi).toBe(1)
  })

  it('kunjungan terbaru menimpa dan bisa menggugurkan prioritas lama', () => {
    const [a, b] = [NIK(1), NIK(2)]
    const hasil = hitung(
      [warga(a, 'A'), warga(b, 'B')],
      [
        kunjungan(a, '2026-01-01', ['TB']),
        kunjungan(a, '2026-02-01', ['Bumil Risti']),
        kunjungan(b, '2026-01-01', ['TB']),
        kunjungan(b, '2026-02-01', []),
      ],
      [a, b],
    )

    expect(hasil[0]!.prioritas.find((r) => r.kode === 'TB')?.jumlah).toBe(0)
    expect(
      hasil[0]!.prioritas.find((r) => r.kode === 'Bumil Risti')?.jumlah,
    ).toBe(1)
    expect(hasil[0]!.denganPrioritas).toBe(1)
    expect(hasil[0]!.tanpaPrioritas).toBe(1)
  })

  it('menangani prioritas nonaktif dan kode custom di luar master', () => {
    const [a, b] = [NIK(1), NIK(2)]
    const daftar: BarisPrioritas[] = [
      ...master,
      {
        id: 4,
        kode: 'LamaKosong',
        nama: 'Lama Kosong',
        urutan: 4,
        aktif: false,
      },
      { id: 5, kode: 'LamaAda', nama: 'Lama Ada', urutan: 5, aktif: false },
    ]
    const hasil = hitung(
      [warga(a, 'A'), warga(b, 'B')],
      [
        kunjungan(a, '2026-02-01', ['LamaAda']),
        kunjungan(b, '2026-02-01', ['Hipertensi']),
      ],
      [a, b],
      daftar,
    )

    const kode = hasil[0]!.prioritas.map((r) => r.kode)
    expect(kode).toContain('TB')
    expect(kode).not.toContain('LamaKosong')
    expect(kode).toContain('LamaAda')
    expect(
      hasil[0]!.prioritas.find((r) => r.kode === 'Hipertensi'),
    ).toMatchObject({ nama: 'Hipertensi', jumlah: 1 })
  })

  it('membatasi contoh warga dan menghitung wargaLainnya', () => {
    const daftarWarga = Array.from({ length: 7 }, (_, i) =>
      warga(NIK(i + 1), `Warga ${i}`),
    )
    const hasil = hitung(
      daftarWarga,
      daftarWarga.map((w) => kunjungan(w.nik, '2026-02-01', ['TB'])),
      daftarWarga.map((w) => w.nik),
    )
    const tb = hasil[0]!.prioritas.find((r) => r.kode === 'TB')
    expect(tb?.jumlah).toBe(7)
    expect(tb?.warga).toHaveLength(5)
    expect(tb?.wargaLainnya).toBe(2)
  })

  it('membaca format lama penilaianByNik dan membatasi fallback ke NIK kepala keluarga', () => {
    const [a, b] = [NIK(1), NIK(2)]

    const legacy = hitung(
      [warga(a, 'A')],
      [
        {
          nik: a,
          tanggal: '2026-02-01',
          waktuSimpan: '2026-02-01T08:00:00.000Z',
          penilaianByNik: { [a]: [{ anggotaId: 'x', prioritas: ['TB'] }] },
        },
      ],
      [a],
    )
    expect(legacy[0]!.prioritas.find((r) => r.kode === 'TB')?.jumlah).toBe(1)

    // Anggota tunggal ber-NIK beda dari kepala keluarga tidak boleh ditebak ke kepala keluarga.
    const bedaAnggota = hitung(
      [warga(a, 'A'), warga(b, 'B')],
      [
        {
          nik: a,
          tanggal: '2026-02-01',
          waktuSimpan: '2026-02-01T08:00:00.000Z',
          anggota: [{ id: 'lain', nik: b, nama: 'B' }],
          penilaian: [{ anggotaId: 'tidak-ada', prioritas: ['TB'] }],
        },
      ],
      [a, b],
    )
    expect(bedaAnggota[0]!.prioritas.find((r) => r.kode === 'TB')?.jumlah).toBe(
      0,
    )

    const tanpaAnggota = hitung(
      [warga(a, 'A')],
      [
        {
          nik: a,
          tanggal: '2026-02-01',
          waktuSimpan: '2026-02-01T08:00:00.000Z',
          penilaian: [{ prioritas: ['TB'] }],
        },
      ],
      [a],
    )
    expect(
      tanpaAnggota[0]!.prioritas.find((r) => r.kode === 'TB')?.jumlah,
    ).toBe(1)
  })
})
