import { describe, expect, it } from 'vitest'
import {
  keCamelCase,
  validasiEdisiVersi,
  validasiFieldPenuh,
  validasiHapusDraftVersi,
  validasiHapusForm,
  validasiNamaField,
  validasiNilaiField,
  validasiNilaiGroup,
  validasiNilaiOpsiTerpilih,
  validasiNik,
  validasiOpsiField,
  validasiSumberOpsi,
  validasiTerbitkanVersi,
} from './validasi'
import type { HasilValidasi, TipeField } from './validasi'
import { maskNik } from './masking-nik'
import { namaTanpaPrefix } from '@/lib/form-builder/aturan-form-bawaan'
import { kolomGroupDefault } from '@/lib/form-builder/group-columns'

const kode = (hasil: HasilValidasi): string | null =>
  hasil.ok ? null : hasil.kode

describe('validasiOpsiField', () => {
  it('meloloskan tipe non-opsi dan sumber dinamis walau opsi statis kosong/duplikat', () => {
    expect(validasiOpsiField({ tipe: 'text', opsi: [] })).toEqual({ ok: true })
    expect(
      validasiOpsiField({
        tipe: 'select',
        opsi: [],
        sumberOpsiDinamis: 'users',
      }),
    ).toEqual({ ok: true })
    expect(
      validasiOpsiField({
        tipe: 'radio',
        opsi: [{ value: 'a' }, { value: 'a' }],
        sumberOpsiDinamis: 'users',
      }),
    ).toEqual({ ok: true })
  })

  it.each([
    ['kosong', 'select' as const, []],
    ['hanya nonaktif', 'radio' as const, [{ value: 'ya', aktif: false }]],
    ['whitespace', 'select' as const, [{ value: '   ' }]],
    ['duplikat', 'checkbox' as const, [{ value: 'Ya' }, { value: 'Ya' }]],
  ])('menolak opsi statis %s', (_, tipe, opsi) => {
    expect(kode(validasiOpsiField({ tipe, opsi }))).toBe('OPSI_KOSONG')
  })
})

describe('validasi status versi', () => {
  it.each([
    ['draft', null],
    ['published', 'VERSI_SUDAH_TERBIT'],
    ['archived', 'VERSI_BUKAN_DRAFT'],
    [null, 'VERSI_TIDAK_ADA'],
  ] as const)('validasiEdisiVersi(%s) -> %s', (status, expected) => {
    expect(kode(validasiEdisiVersi(status))).toBe(expected)
  })

  it.each([
    ['draft', null],
    ['published', 'VERSI_SUDAH_TERBIT'],
    ['archived', 'VERSI_BUKAN_DRAFT'],
    [null, 'VERSI_TIDAK_ADA'],
  ] as const)('validasiTerbitkanVersi(%s) -> %s', (status, expected) => {
    expect(kode(validasiTerbitkanVersi(status))).toBe(expected)
  })
})

describe('validasiNilaiField', () => {
  const opsi = [
    { value: 'Ya' },
    { value: 'Tidak' },
    { value: 'Lama', aktif: false },
  ]

  it.each<[TipeField, unknown, boolean]>([
    ['text', null, true],
    ['text', '', true],
    ['text', 42, false],
    ['number', '42', false],
    ['number', Number.NaN, false],
    ['number', Infinity, false],
    ['date', '2026-02-28', true],
    ['date', '2026-02-30', false],
    ['date', '28-02-2026', false],
    ['time', '23:59', true],
    ['time', '24:00', false],
    ['radio', 'Ya', true],
    ['radio', 'Mungkin', false],
    ['select', 'Lama', false],
    ['checkbox', ['Ya', 'Tidak'], true],
    ['checkbox', 'Ya', false],
    ['checkbox', ['Ya', 'Mungkin'], false],
  ])('tipe %s dengan nilai %j -> ok=%s', (tipe, value, ok) => {
    const hasil = validasiNilaiField({ tipe, value, opsi })
    expect(hasil.ok).toBe(ok)
    if (!ok) expect(kode(hasil)).toBe('NILAI_TIDAK_COCOK')
  })

  it('memvalidasi format dan prefix path storage pada image', () => {
    expect(
      validasiNilaiField({
        tipe: 'image',
        value: [{ name: 'a.jpg', path: 'form/abc.jpg' }],
      }),
    ).toEqual({ ok: true })

    for (const value of [
      123,
      [{ name: 'a.jpg', path: 'kunjungan-rumah/abc.jpg' }],
      [{ name: 'a.jpg', dataUrl: 'data:image/jpeg;base64,AAA' }],
      [{ name: 'a'.repeat(201), path: 'form/a.jpg' }],
    ]) {
      expect(kode(validasiNilaiField({ tipe: 'image', value }))).toBe(
        'NILAI_TIDAK_COCOK',
      )
    }
  })

  it('memvalidasi bentuk, batas baris, dan tipe kolom pada group', () => {
    expect(
      validasiNilaiField({
        tipe: 'group',
        value: [{ nik: '3273010101900001', umur: 30, hadir: true }],
      }),
    ).toEqual({ ok: true })
    expect(validasiNilaiField({ tipe: 'group', value: [] })).toEqual({
      ok: true,
    })
    expect(
      kode(validasiNilaiField({ tipe: 'group', value: { nama: 'Siti' } })),
    ).toBe('GROUP_BARIS_SISIP')
    expect(
      kode(validasiNilaiGroup({ value: [{ nama: 'Siti' }], maxBaris: 0 })),
    ).toBe('GROUP_BARIS_TERLALU_BANYAK')

    for (const value of [
      ['Siti'],
      [null],
      [{ anak: { nama: 'Siti' } }],
      [{ anggota: ['Siti'] }],
      [{ fn: () => 'Siti' }],
      [{ nama: undefined }],
    ]) {
      expect(kode(validasiNilaiField({ tipe: 'group', value }))).toBe(
        'GROUP_NILAI_SISIP',
      )
    }

    const columns = [
      { key: 'umur', label: 'Umur', type: 'number' as const, options: [] },
      {
        key: 'status',
        label: 'Status',
        type: 'select' as const,
        options: ['Aktif'],
      },
    ]
    expect(
      validasiNilaiGroup({ value: [{ umur: 20, status: 'Aktif' }], columns }),
    ).toEqual({ ok: true })
    expect(kode(validasiNilaiGroup({ value: [{ umur: '20' }], columns }))).toBe(
      'NILAI_TIDAK_COCOK',
    )
    expect(
      kode(validasiNilaiGroup({ value: [{ status: 'Lain' }], columns })),
    ).toBe('NILAI_TIDAK_COCOK')
  })
})

describe('validasiNik & maskNik', () => {
  it('menerima 16 digit dan menolak format lain', () => {
    expect(validasiNik('3273010101900001')).toEqual({ ok: true })
    expect(kode(validasiNik('327301010190000A'))).toBe('NIK_TIDAK_VALID')
    expect(kode(validasiNik('12345'))).toBe('NIK_TIDAK_VALID')
  })

  it('menyembunyikan digit tengah NIK dan tidak membocorkan NIK pendek', () => {
    expect(maskNik('3273010101900001')).toBe('3273****0001')
    expect(maskNik('12345678')).toBe('1234****5678')
    expect(maskNik('123')).toBe('****')
  })
})

describe('validasiNilaiOpsiTerpilih', () => {
  const opsi = [{ value: 'a' }, { value: 'b' }, { value: 'c', aktif: false }]

  it.each<[TipeField, unknown, boolean]>([
    ['select', 'a', true],
    ['select', '  a  ', true],
    ['checkbox', ['a', 'b'], true],
    ['checkbox', [], true],
    ['text', 'bebas', true],
    ['select', 'zzz', false],
    ['select', 'c', false],
    ['select', 42, false],
    ['checkbox', ['a', 'zzz'], false],
  ])('%s dengan nilai %j -> ok=%s', (tipe, nilai, ok) => {
    const hasil = validasiNilaiOpsiTerpilih({ tipe, nilai, opsi })
    expect(hasil.ok).toBe(ok)
    if (!ok) expect(kode(hasil)).toBe('OPSI_TIDAK_VALID')
  })
})

describe('validasiNamaField & keCamelCase', () => {
  it.each([
    [{ nama: 'tekanan_darah', label: 'Tekanan darah' }, true],
    [{ nama: 'tekananDarah', label: 'Tekanan darah' }, true],
    [{ nama: 'a'.repeat(100), label: 'a'.repeat(255) }, true],
    [{ nama: 'nama-field', label: 'Nama' }, false],
    [{ nama: 'nama spasi', label: 'Nama' }, false],
    [{ nama: 'a'.repeat(101), label: 'Nama' }, false],
    [{ nama: 'nama', label: '   ' }, false],
    [{ nama: 'nama', label: 'a'.repeat(256) }, false],
  ])('%j -> ok=%s', (params, ok) => {
    const hasil = validasiNamaField(params)
    expect(hasil.ok).toBe(ok)
    if (!ok) expect(kode(hasil)).toBe('NAMA_FIELD_TIDAK_VALID')
  })

  it.each([
    ['Tekanan darah', 'tekananDarah'],
    ['Darah Banget', 'darahBanget'],
    ['RT / RW', 'rtRw'],
    ['tekananDarah', 'tekananDarah'],
    ['Ibu Hamil (K1)', 'ibuHamilK1'],
    ['   ', ''],
  ])('keCamelCase(%s) -> %s', (input, expected) => {
    expect(keCamelCase(input)).toBe(expected)
  })
})

describe('validasiSumberOpsi', () => {
  const kosong: readonly { value: string }[] = []

  it('menerima kombinasi sumber dan opsi yang sah', () => {
    expect(validasiSumberOpsi({ tipe: 'text', opsi: kosong })).toEqual({
      ok: true,
    })
    expect(
      validasiSumberOpsi({
        tipe: 'select',
        opsi: [{ value: '  ' }],
        optionSourceType: 'enum',
        optionSourceKey: 'agama',
      }),
    ).toEqual({ ok: true })
    expect(
      validasiSumberOpsi({
        tipe: 'text',
        opsi: [{ value: 'Budi' }],
        optionSourceType: 'suggest',
      }),
    ).toEqual({ ok: true })
  })

  it.each([
    [
      'bucket di type',
      { optionSourceType: 'bucket=', optionSourceKey: 'bucket=k1' },
      'SUMBER_OPSI_TIDAK_DIKENAL',
    ],
    [
      'bucket di key',
      { optionSourceType: 'enum', optionSourceKey: 'bucket=k1' },
      'SUMBER_OPSI_TIDAK_DIKENAL',
    ],
    [
      'type tak dikenal',
      { optionSourceType: 'entah', optionSourceKey: 'x' },
      'SUMBER_OPSI_TIDAK_DIKENAL',
    ],
    [
      'key tak dikenal',
      { optionSourceType: 'enum', optionSourceKey: 'entah' },
      'SUMBER_OPSI_TIDAK_DIKENAL',
    ],
    [
      'sumber + opsi manual',
      {
        opsi: [{ value: 'Islam' }],
        optionSourceType: 'enum',
        optionSourceKey: 'agama',
      },
      'SUMBER_OPSI_TIDAK_DIKENAL',
    ],
    [
      'cari_warga + opsi manual',
      {
        tipe: 'text' as const,
        opsi: [{ value: 'Budi' }],
        optionSourceType: 'cari_warga',
        optionSourceKey: 'nama_art',
      },
      'SUMBER_OPSI_TIDAK_DIKENAL',
    ],
    [
      'enum di number',
      {
        tipe: 'number' as const,
        optionSourceType: 'enum',
        optionSourceKey: 'agama',
      },
      'SUMBER_OPSI_TIPE_SALAH',
    ],
    [
      'suggest di select',
      { optionSourceType: 'suggest' },
      'SUMBER_OPSI_TIPE_SALAH',
    ],
    [
      'cari_warga di select',
      { optionSourceType: 'cari_warga', optionSourceKey: 'nama_art' },
      'SUMBER_OPSI_TIPE_SALAH',
    ],
    [
      'sumber server warga di radio',
      {
        tipe: 'radio' as const,
        optionSourceType: 'warga',
        optionSourceKey: 'jenis_jamban_saniter',
      },
      'SUMBER_OPSI_TIPE_SALAH',
    ],
    [
      'enum pilih-satu di checkbox',
      {
        tipe: 'checkbox' as const,
        optionSourceType: 'enum',
        optionSourceKey: 'agama',
      },
      'SUMBER_OPSI_TIPE_SALAH',
    ],
  ])('menolak %s', (_, ubah, expected) => {
    expect(
      kode(validasiSumberOpsi({ tipe: 'select', opsi: kosong, ...ubah })),
    ).toBe(expected)
  })
})

describe('validasiFieldPenuh', () => {
  const teks = {
    nama: 'nama_warga',
    label: 'Nama warga',
    tipe: 'text' as const,
  }

  it('meloloskan daftar field valid termasuk group, sumber dinamis, dan field bertanda hapus', () => {
    expect(
      validasiFieldPenuh({
        fields: [
          teks,
          {
            nama: 'kelompok',
            label: 'Kelompok',
            tipe: 'group',
            jumlahKolom: 2,
            groupColumns: kolomGroupDefault(2),
          },
          {
            nama: 'petugas',
            label: 'Petugas',
            tipe: 'select',
            optionSourceType: 'users',
          },
          { nama: 'Salah Nama', label: '', tipe: 'select', hapus: true },
        ],
      }),
    ).toEqual({ ok: true })
  })

  it('menolak nama dobel (termasuk berbeda spasi) dan field opsi kosong', () => {
    expect(
      kode(
        validasiFieldPenuh({
          fields: [teks, { ...teks, nama: ' nama_warga ' }],
        }),
      ),
    ).toBe('NAMA_FIELD_BENTARAK')

    expect(
      kode(
        validasiFieldPenuh({
          fields: [teks, { nama: 'status', label: 'Status', tipe: 'select' }],
        }),
      ),
    ).toBe('OPSI_FIELD_KOSONG')
  })

  it('memvalidasi aturan jumlahKolom dan definisi groupColumns', () => {
    expect(
      kode(
        validasiFieldPenuh({
          fields: [{ nama: 'g', label: 'G', tipe: 'group', jumlahKolom: 0 }],
        }),
      ),
    ).toBe('KOLOM_GROUP_KOSONG')
    expect(
      kode(
        validasiFieldPenuh({
          fields: [{ nama: 'g', label: 'G', tipe: 'group', jumlahKolom: 2 }],
        }),
      ),
    ).toBe('KOLOM_GROUP_KOSONG')
    expect(
      kode(validasiFieldPenuh({ fields: [{ ...teks, jumlahKolom: 2 }] })),
    ).toBe('KOLOM_GROUP_KOSONG')
    expect(
      kode(
        validasiFieldPenuh({
          fields: [
            {
              nama: 'g',
              label: 'G',
              tipe: 'group',
              jumlahKolom: 1,
              groupColumns: [
                { key: 'k1', label: 'Pilihan', type: 'select', options: [] },
              ],
            },
          ],
        }),
      ),
    ).toBe('OPSI_KOSONG')
  })

  it('normalisasiNama membuka prefix :: dan tetap mendeteksi bentrok nama dasar', () => {
    expect(
      kode(
        validasiFieldPenuh({
          fields: [{ nama: 'keluargaInfo::nik', label: 'NIK', tipe: 'text' }],
        }),
      ),
    ).toBe('NAMA_FIELD_TIDAK_VALID')

    expect(
      validasiFieldPenuh({
        normalisasiNama: namaTanpaPrefix,
        fields: [{ nama: 'keluargaInfo::nik', label: 'NIK', tipe: 'text' }],
      }),
    ).toEqual({ ok: true })

    expect(
      kode(
        validasiFieldPenuh({
          normalisasiNama: namaTanpaPrefix,
          fields: [
            { nama: 'keluargaInfo::nik', label: 'NIK', tipe: 'text' },
            { nama: 'nik', label: 'NIK lagi', tipe: 'text' },
          ],
        }),
      ),
    ).toBe('NAMA_FIELD_BENTARAK')
  })

  it('fieldBawaan melonggarkan pola/opsi/kolom tetapi tetap menjaga label, unik, dan isolasi field baru', () => {
    const bawaan = (nama: string, tipe: TipeField, label = 'Label') => ({
      nama,
      label,
      tipe,
      fieldBawaan: true,
    })

    expect(
      validasiFieldPenuh({
        fields: [
          bawaan('tglPengumpulan', 'date'),
          bawaan('jkn', 'checkbox'),
          bawaan('record_legacy', 'group'),
        ],
      }),
    ).toEqual({ ok: true })

    expect(
      kode(validasiFieldPenuh({ fields: [bawaan('nik', 'text', '   ')] })),
    ).toBe('NAMA_FIELD_TIDAK_VALID')
    expect(
      kode(
        validasiFieldPenuh({
          fields: [bawaan('nik', 'text'), bawaan('nik', 'text', 'NIK 2')],
        }),
      ),
    ).toBe('NAMA_FIELD_BENTARAK')
    expect(
      kode(
        validasiFieldPenuh({
          fields: [
            bawaan('tglPengumpulan', 'date'),
            { nama: 'bukan-pola', label: 'Nama', tipe: 'text' },
          ],
        }),
      ),
    ).toBe('NAMA_FIELD_TIDAK_VALID')
  })
})

describe('validasiHapusForm', () => {
  const base = {
    nama: 'Form Uji Coba',
    kode: null as string | null,
    ringkasan: {
      jumlahVersi: 3,
      jumlahSubmit: 0,
      jumlahJawaban: 0,
      jumlahWarga: 0,
      tanggalTerakhir: null,
    },
  }

  it.each([
    ['tanpa isian', {}, null],
    [
      'hapus permanen tanpa isian tidak perlu konfirmasi',
      { hapusPermanent: true, konfirmasiNama: null },
      null,
    ],
    ['form bawaan', { kode: 'CHECKLIST_KUNJUNGAN_RUMAH' }, 'FORM_BAWAAN'],
    [
      'berisian tanpa hapusPermanent',
      { ringkasan: { ...base.ringkasan, jumlahSubmit: 2 } },
      'FORM_PUNYA_ISIAN',
    ],
    [
      'hapusPermanent tanpa konfirmasi',
      {
        ringkasan: { ...base.ringkasan, jumlahSubmit: 1 },
        hapusPermanent: true,
      },
      'KONFIRMASI_NAMA_SALAH',
    ],
    [
      'konfirmasi beda huruf kapital',
      {
        ringkasan: { ...base.ringkasan, jumlahSubmit: 1 },
        hapusPermanent: true,
        konfirmasiNama: 'form uji coba',
      },
      'KONFIRMASI_NAMA_SALAH',
    ],
    [
      'konfirmasi cocok setelah trim',
      {
        ringkasan: { ...base.ringkasan, jumlahSubmit: 1 },
        hapusPermanent: true,
        konfirmasiNama: '  Form Uji Coba  ',
      },
      null,
    ],
  ])('%s -> %s', (_, ubah, expected) => {
    expect(kode(validasiHapusForm({ ...base, ...ubah }))).toBe(expected)
  })
})

describe('validasiHapusDraftVersi', () => {
  const dasar = {
    status: 'draft' as string | null,
    jumlahVersi: 2,
    ringkasan: { jumlahSubmit: 0, jumlahField: 5, jumlahSection: 2 },
  }

  it.each([
    ['draft valid', {}, null],
    ['archived tanpa isian', { status: 'archived' }, null],
    ['versi hilang', { status: null }, 'VERSI_TIDAK_ADA'],
    ['published', { status: 'published' }, 'VERSI_BUKAN_DRAFT'],
    [
      'sudah punya isian',
      { ringkasan: { jumlahSubmit: 3, jumlahField: 5, jumlahSection: 2 } },
      'FORM_PUNYA_ISIAN',
    ],
    ['versi satu-satunya', { jumlahVersi: 1 }, 'VERSI_HANYA_SATU'],
  ])('%s -> %s', (_, ubah, expected) => {
    expect(kode(validasiHapusDraftVersi({ ...dasar, ...ubah }))).toBe(expected)
  })
})
