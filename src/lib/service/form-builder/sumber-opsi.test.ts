import { describe, expect, it } from 'vitest'
import {
  SUMBER_CARI_WARGA,
  SUMBER_OPSI,
  SUMBER_SUGGEST,
  WARGA_KEYS,
  cariSumber,
  labelEnum,
  nilaiEnum,
  opsiEnum,
  tipeBolehPakaiSumber,
} from './sumber-opsi'

describe('katalog SUMBER_OPSI', () => {
  it('konsisten: type+key unik, semua enum punya nilai, semua warga ada di WARGA_KEYS', () => {
    const kunci = SUMBER_OPSI.map((s) => `${s.type}::${s.key}`)
    expect(new Set(kunci).size).toBe(kunci.length)

    for (const s of SUMBER_OPSI) {
      if (s.type === 'enum') {
        expect(nilaiEnum(s.key)?.length, s.key).toBeGreaterThan(0)
      }
      if (s.type === 'warga') {
        expect(WARGA_KEYS, s.key).toContain(s.key)
      }
    }
  })
})

describe('cariSumber', () => {
  it('mencocokkan type+key, fallback saat key kosong untuk data lama, dan mengabaikan key pada suggest', () => {
    expect(cariSumber('enum', 'agama')?.key).toBe('agama')
    expect(cariSumber('enum', 'entah')).toBeNull()
    expect(cariSumber(null, 'agama')).toBeNull()
    expect(cariSumber('users', null)?.type).toBe('users')
    expect(cariSumber('users', '')?.type).toBe('users')
    expect(cariSumber(SUMBER_SUGGEST, null)?.type).toBe(SUMBER_SUGGEST)
  })
})

describe('labelEnum & opsiEnum', () => {
  it('memformat label tampilan proper-case tanpa mengubah nilai enum tersimpan', () => {
    expect(opsiEnum('status_kawin')).toEqual([
      { value: 'belum kawin', label: 'Belum Kawin' },
      { value: 'kawin', label: 'Kawin' },
      { value: 'cerai mati', label: 'Cerai Mati' },
      { value: 'cerai hidup', label: 'Cerai Hidup' },
    ])
    expect(opsiEnum('jenis_kelamin')).toEqual([
      { value: 'laki-laki', label: 'Laki-Laki' },
      { value: 'perempuan', label: 'Perempuan' },
    ])
    expect(labelEnum('SWASTA')).toBe('Swasta')
    expect(labelEnum('Famili lain')).toBe('Famili Lain')
    expect(labelEnum('PNS')).toBe('PNS')
  })
})

describe('tipeBolehPakaiSumber', () => {
  it.each([
    { tipe: 'select' as const, type: 'enum', key: 'agama', boleh: true },
    { tipe: 'radio' as const, type: 'enum', key: 'agama', boleh: true },
    { tipe: 'checkbox' as const, type: 'enum', key: 'agama', boleh: false },
    {
      tipe: 'checkbox' as const,
      type: 'enum',
      key: 'jenis_kelamin',
      boleh: false,
    },
    { tipe: 'radio' as const, type: 'faskes', key: 'jenis', boleh: true },
    { tipe: 'checkbox' as const, type: 'faskes', key: 'jenis', boleh: false },
    { tipe: 'select' as const, type: 'users', key: 'petugas', boleh: true },
    {
      tipe: 'select' as const,
      type: 'warga',
      key: 'jenis_jamban_saniter',
      boleh: true,
    },
    { tipe: 'radio' as const, type: 'users', key: 'petugas', boleh: false },
    {
      tipe: 'radio' as const,
      type: 'warga',
      key: 'jenis_jamban_saniter',
      boleh: false,
    },
    {
      tipe: 'checkbox' as const,
      type: 'warga',
      key: 'kelurahan',
      boleh: false,
    },
    { tipe: 'text' as const, type: SUMBER_SUGGEST, key: 'text', boleh: true },
    {
      tipe: 'text' as const,
      type: SUMBER_CARI_WARGA,
      key: 'nama_art',
      boleh: true,
    },
    { tipe: 'text' as const, type: SUMBER_CARI_WARGA, key: 'nik', boleh: true },
    { tipe: 'number' as const, type: null, key: null, boleh: true },
    { tipe: 'text' as const, type: 'enum', key: 'agama', boleh: false },
    { tipe: 'text' as const, type: 'users', key: 'petugas', boleh: false },
    {
      tipe: 'select' as const,
      type: SUMBER_SUGGEST,
      key: 'text',
      boleh: false,
    },
    {
      tipe: 'select' as const,
      type: SUMBER_CARI_WARGA,
      key: 'nama_art',
      boleh: false,
    },
    {
      tipe: 'date' as const,
      type: SUMBER_CARI_WARGA,
      key: 'nama_art',
      boleh: false,
    },
    {
      tipe: 'text' as const,
      type: SUMBER_CARI_WARGA,
      key: 'entah',
      boleh: false,
    },
    { tipe: 'select' as const, type: 'entah', key: 'x', boleh: false },
  ])('$tipe + $type/$key -> $boleh', ({ tipe, type, key, boleh }) => {
    expect(tipeBolehPakaiSumber({ tipe, type, key })).toBe(boleh)
  })
})
