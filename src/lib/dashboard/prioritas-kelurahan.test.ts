import { describe, expect, it } from 'vitest'
import type { BarisPrioritas } from '@/lib/prioritas/prioritas'
import {
  filterKelompokKk,
  gabungPrioritasKelurahan,
  hitungPrioritasKelurahan,
} from './prioritas-kelurahan'
import type {
  KunjunganPrioritas,
  PrioritasKelurahan,
  WargaKelurahan,
} from './prioritas-kelurahan'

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
  namaKk?: string,
): WargaKelurahan => ({ nik, nama, kelurahan, ref: `ref-${nama}`, namaKk })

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

    const daftarHasil = hasil[0]!.prioritas
    // Warga dengan prioritas nonaktif tidak boleh digeser ke tanpaPrioritas.
    expect(hasil[0]).toMatchObject({
      denganPrioritas: 2,
      tanpaPrioritas: 0,
    })
    expect(daftarHasil.find((r) => r.kode === 'TB')).toMatchObject({
      aktif: true,
      terdaftar: true,
      jumlah: 0,
    })
    expect(daftarHasil.find((r) => r.kode === 'LamaKosong')).toMatchObject({
      nama: 'Lama Kosong',
      aktif: false,
      terdaftar: true,
      jumlah: 0,
    })
    expect(daftarHasil.find((r) => r.kode === 'LamaAda')).toMatchObject({
      nama: 'Lama Ada',
      aktif: false,
      terdaftar: true,
      jumlah: 1,
    })
    expect(daftarHasil.find((r) => r.kode === 'Hipertensi')).toMatchObject({
      nama: 'Hipertensi',
      aktif: false,
      terdaftar: false,
      jumlah: 1,
    })
  })

  it('mempertahankan urutan prioritas master saat status aktif/nonaktif berubah', () => {
    const a = NIK(1)
    const aktifSemua: BarisPrioritas[] = [
      ...master,
      { id: 4, kode: 'Hipertensi', nama: 'Hipertensi', urutan: 4, aktif: true },
      { id: 5, kode: 'Stunting', nama: 'Stunting', urutan: 5, aktif: true },
    ]
    const hipertensiNonaktif = aktifSemua.map((p) =>
      p.kode === 'Hipertensi' ? { ...p, aktif: false } : p,
    )

    const sebelum = hitung([warga(a, 'A')], [], [], aktifSemua)[0]!.prioritas
    const sesudah = hitung([warga(a, 'A')], [], [], hipertensiNonaktif)[0]!
      .prioritas

    expect(sesudah.map((r) => r.kode)).toEqual(sebelum.map((r) => r.kode))
    expect(sesudah.find((r) => r.kode === 'Hipertensi')?.aktif).toBe(false)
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

  it('menyertakan seluruh anggota KK, nama KK berbeda kapital/spasi tetap satu rumah tangga', () => {
    const [kepala, anak, tetangga] = [NIK(1), NIK(2), NIK(3)]
    const hasil = hitung(
      [
        warga(kepala, 'Budi Santoso', 'Mayangan', 'Budi Santoso'),
        warga(anak, 'Feri Romadoni', 'Mayangan', ' budi santoso '),
        warga(tetangga, 'Sari', 'Mayangan', 'Sari'),
      ],
      [kunjungan(anak, '2026-02-01', ['TB'])],
      [kepala, anak, tetangga],
    )

    const tb = hasil[0]!.prioritas.find((r) => r.kode === 'TB')
    expect(tb?.warga).toHaveLength(1)
    expect(tb?.warga[0]).toMatchObject({
      nama: 'Feri Romadoni',
      namaKk: 'budi santoso',
    })
    // Satu kelompok KK per prioritas; kepala KK lebih dulu, lalu anggota lain urut nama.
    expect(tb?.kelompokKk).toHaveLength(1)
    expect(tb?.kelompokKk[0]?.anggota).toEqual([
      {
        nama: 'Budi Santoso',
        ref: 'ref-Budi Santoso',
        kepala: true,
        nik: kepala,
      },
      {
        nama: 'Feri Romadoni',
        ref: 'ref-Feri Romadoni',
        kepala: false,
        nik: anak,
      },
    ])
  })

  it('nama KK yang sama di kelurahan berbeda tidak tercampur, dan tanpa nama KK menjadi KK sendiri', () => {
    const [a, b, c] = [NIK(1), NIK(2), NIK(3)]
    const hasil = hitung(
      [
        warga(a, 'Ani', 'Mayangan', 'Keluarga X'),
        warga(b, 'Budi', 'Trajeng', 'Keluarga X'),
        warga(c, 'Citra', 'Trajeng'),
      ],
      [
        kunjungan(a, '2026-02-01', ['TB']),
        kunjungan(b, '2026-02-01', ['TB']),
        kunjungan(c, '2026-02-01', ['TB']),
      ],
      [a, b, c],
    )

    const tbMayangan = hasil
      .find((h) => h.kelurahan === 'Mayangan')!
      .prioritas.find((r) => r.kode === 'TB')
    expect(tbMayangan?.kelompokKk[0]?.anggota.map((x) => x.nama)).toEqual([
      'Ani',
    ])

    const tbTrajeng = hasil
      .find((h) => h.kelurahan === 'Trajeng')!
      .prioritas.find((r) => r.kode === 'TB')
    expect(
      tbTrajeng?.kelompokKk
        .find((k) => k.namaKk === 'Keluarga X')
        ?.anggota.map((x) => x.nama),
    ).toEqual(['Budi'])
    expect(tbTrajeng?.warga.find((w) => w.nama === 'Citra')).toMatchObject({
      namaKk: 'Citra',
    })
    expect(
      tbTrajeng?.kelompokKk.find((k) => k.namaKk === 'Citra')?.anggota,
    ).toHaveLength(1)
  })

  it('menyertakan kelurahan pada setiap warga dan mendukung daftar penuh tanpa batas', () => {
    const daftarWarga = Array.from({ length: 7 }, (_, i) =>
      warga(NIK(i + 1), `Warga ${i + 1}`, 'Trajeng'),
    )
    const hasil = hitungPrioritasKelurahan({
      warga: daftarWarga,
      dikunjungi: daftarWarga.map((w) => w.nik),
      kunjungan: daftarWarga.map((w) => kunjungan(w.nik, '2026-02-01', ['TB'])),
      daftarPrioritas: master,
      batasWarga: Number.POSITIVE_INFINITY,
    })

    const tb = hasil[0]!.prioritas.find((r) => r.kode === 'TB')
    expect(tb?.jumlah).toBe(7)
    expect(tb?.warga).toHaveLength(7)
    expect(tb?.wargaLainnya).toBe(0)
    expect(tb?.warga[0]?.kelurahan).toBe('Trajeng')
  })
})

describe('gabungPrioritasKelurahan', () => {
  it('menggabungkan semua kelurahan, menghitung ulang persen, dan mengurutkan warga terbaru dulu', () => {
    const [a, b, c, d] = [NIK(1), NIK(2), NIK(3), NIK(4)]
    const perKel = hitungPrioritasKelurahan({
      warga: [
        warga(a, 'Budi', 'Mayangan'),
        warga(b, 'Ani', 'Mayangan'),
        warga(c, 'Citra', 'Trajeng'),
        warga(d, 'Dedi', 'Trajeng'),
      ],
      dikunjungi: [a, b, c],
      kunjungan: [
        kunjungan(a, '2026-01-10', ['TB']),
        kunjungan(b, '2026-02-05', []),
        kunjungan(c, '2026-03-01', ['TB', 'Bumil Risti']),
      ],
      daftarPrioritas: master,
      batasWarga: Number.POSITIVE_INFINITY,
    })

    const semua = gabungPrioritasKelurahan(perKel, 'all')
    expect(semua).toMatchObject({
      kelurahan: 'Semua kelurahan',
      total: 4,
      dikunjungi: 3,
      belumDikunjungi: 1,
      denganPrioritas: 2,
      tanpaPrioritas: 1,
    })

    const tb = semua.prioritas.find((r) => r.kode === 'TB')
    expect(tb).toMatchObject({
      jumlah: 2,
      pct: 50,
      wargaLainnya: 0,
    })
    expect(tb?.warga.map((w) => `${w.nama}:${w.kelurahan}`)).toEqual([
      'Citra:Trajeng',
      'Budi:Mayangan',
    ])

    const bumil = semua.prioritas.find((r) => r.kode === 'Bumil Risti')
    expect(bumil).toMatchObject({ jumlah: 1, pct: 25 })
  })

  it('memfilter satu kelurahan secara case-insensitive dan menangani kelurahan tanpa data', () => {
    const [a, b] = [NIK(1), NIK(2)]
    const perKel = hitungPrioritasKelurahan({
      warga: [warga(a, 'Ani', 'Mayangan'), warga(b, 'Budi', 'Trajeng')],
      dikunjungi: [a, b],
      kunjungan: [
        kunjungan(a, '2026-02-01', ['TB']),
        kunjungan(b, '2026-02-02', ['Bumil Risti']),
      ],
      daftarPrioritas: master,
      batasWarga: Number.POSITIVE_INFINITY,
    })

    const mayangan = gabungPrioritasKelurahan(perKel, 'mayangan')
    expect(mayangan.kelurahan).toBe('Mayangan')
    expect(mayangan.total).toBe(1)
    expect(mayangan.prioritas.find((r) => r.kode === 'TB')?.jumlah).toBe(1)
    expect(
      mayangan.prioritas.find((r) => r.kode === 'Bumil Risti')?.jumlah,
    ).toBe(0)

    const kosong = gabungPrioritasKelurahan(perKel, 'Tambaan')
    expect(kosong).toMatchObject({
      kelurahan: 'Tambaan',
      total: 0,
      dikunjungi: 0,
      belumDikunjungi: 0,
      denganPrioritas: 0,
      tanpaPrioritas: 0,
    })
    expect(kosong.prioritas.map((r) => r.kode)).toEqual([
      'TB',
      'Bumil Risti',
      'Balita Risti',
    ])
    expect(kosong.prioritas.every((r) => r.jumlah === 0)).toBe(true)
  })

  it('tidak gagal bila baris dari data lama belum memuat kelompokKk', () => {
    const lama = [
      {
        kelurahan: 'Mayangan',
        total: 1,
        dikunjungi: 1,
        belumDikunjungi: 0,
        denganPrioritas: 1,
        tanpaPrioritas: 0,
        prioritas: [
          {
            kode: 'TB',
            nama: 'TB',
            aktif: true,
            terdaftar: true,
            jumlah: 1,
            pct: 100,
            warga: [
              {
                nama: 'Ani',
                ref: 'ref-Ani',
                kelurahan: 'Mayangan',
                tanggal: '2026-02-01',
                namaKk: 'Ani',
                kunciKk: 'diri:1',
              },
            ],
            wargaLainnya: 0,
          },
        ],
      },
    ] as unknown as PrioritasKelurahan[]

    const semua = gabungPrioritasKelurahan(lama, 'all')
    expect(semua.prioritas.find((r) => r.kode === 'TB')?.kelompokKk).toEqual([])
  })

  it("meneruskan surveyId ke warga dan memilih surveyId terbaru pada kelompokKk serta mencocokkan Tambaan dengan Tamba'an", () => {
    const [kepala, anak] = [NIK(1), NIK(2)]
    const perKel = hitungPrioritasKelurahan({
      warga: [
        warga(kepala, 'Abdul Malik', "Tamba'an", 'Abdul Malik'),
        warga(anak, 'Siti', "Tamba'an", 'Abdul Malik'),
      ],
      dikunjungi: [kepala, anak],
      kunjungan: [
        {
          ...kunjungan(kepala, '2026-01-10', ['TB']),
          surveyId: 'srv-lama',
        },
        {
          ...kunjungan(anak, '2026-02-20', ['TB']),
          surveyId: 'srv-baru',
        },
      ],
      daftarPrioritas: master,
      batasWarga: Number.POSITIVE_INFINITY,
    })

    const tambaan = gabungPrioritasKelurahan(perKel, 'Tambaan')
    expect(tambaan.kelurahan).toBe("Tamba'an")
    const tb = tambaan.prioritas.find((r) => r.kode === 'TB')
    expect(tb?.warga.find((w) => w.nama === 'Abdul Malik')?.surveyId).toBe(
      'srv-lama',
    )
    expect(tb?.warga.find((w) => w.nama === 'Siti')?.surveyId).toBe('srv-baru')
    expect(tb?.kelompokKk[0]?.surveyId).toBe('srv-baru')
  })

  it('menyelaraskan populasi sasaran, menggabungkan variasi ejaan kelurahan, dan memecah seri surveyId dengan waktuSimpan', () => {
    const [a, b, c] = [NIK(1), NIK(2), NIK(3)]
    const perKel = hitungPrioritasKelurahan({
      warga: [
        warga(a, 'Abdul Malik', "Tamba'an", 'Abdul Malik'),
        warga(b, 'Siti', 'Tambaan', 'Abdul Malik'),
        warga(c, 'Budi', 'Tambaan', 'Budi'),
      ],
      dikunjungi: [a, b, c],
      kunjungan: [
        {
          ...kunjungan(a, '2026-02-20', ['TB']),
          waktuSimpan: '2026-02-20T08:00:00.000Z',
          surveyId: 'srv-pagi',
        },
        {
          ...kunjungan(b, '2026-02-20', ['TB']),
          waktuSimpan: '2026-02-20T14:00:00.000Z',
          surveyId: 'srv-siang',
        },
        {
          ...kunjungan(c, '2026-03-01', ['TB']),
          waktuSimpan: '2026-03-01T09:00:00.000Z',
          surveyId: 'srv-maret',
        },
      ],
      daftarPrioritas: master,
      populasiKelurahan: [
        { name: "Tamba'an", total: 100 },
        { name: 'Mayangan', total: 50 },
      ],
      batasWarga: Number.POSITIVE_INFINITY,
    })

    // Kelurahan tanpa kunjungan tetap hadir dengan populasi targetnya.
    const mayangan = gabungPrioritasKelurahan(perKel, 'Mayangan')
    expect(mayangan).toMatchObject({
      total: 50,
      dikunjungi: 0,
      belumDikunjungi: 50,
    })

    // "Tamba'an" dan "Tambaan" tergabung dalam satu bucket dan populasi mengikuti target.
    const tambaan = gabungPrioritasKelurahan(perKel, 'Tambaan')
    expect(tambaan).toMatchObject({
      kelurahan: "Tamba'an",
      total: 100,
      dikunjungi: 3,
      belumDikunjungi: 97,
    })
    const tb = tambaan.prioritas.find((r) => r.kode === 'TB')
    // Urut terbaru dulu (Budi 2026-03-01 sebelum Abdul Malik 2026-02-20).
    expect(tb?.kelompokKk.map((k) => k.namaKk)).toEqual(['Budi', 'Abdul Malik'])
    // Kunjungan di tanggal yang sama memilih waktuSimpan yang lebih baru.
    expect(tb?.kelompokKk[1]?.surveyId).toBe('srv-siang')
    // filterKelompokKk mendukung pencarian nama KK, nama anggota, dan NIK.
    expect(filterKelompokKk(tb!.kelompokKk, 'Siti')).toHaveLength(1)
    expect(filterKelompokKk(tb!.kelompokKk, b)).toHaveLength(1)
    expect(filterKelompokKk(tb!.kelompokKk, 'tidak-ada')).toHaveLength(0)
  })
})
