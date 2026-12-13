import { describe, expect, it } from 'vitest'
import { escapeCsvCell, formatNamaSection, pesanError } from '@/lib/utils'

describe('pesanError', () => {
  it('memprioritaskan properti pesan di atas Error.message', () => {
    // Server menempelkan field `pesan` yang ramah pengguna pada objek Error.
    const err = Object.assign(new Error('dari message'), {
      pesan: 'NIK sudah terdaftar',
    })
    expect(pesanError(err, 'cadangan')).toBe('NIK sudah terdaftar')
    expect(pesanError(new Error('gagal menyimpan'), 'cadangan')).toBe(
      'gagal menyimpan',
    )
  })

  it('memakai cadangan bila pesan kosong, spasi, bukan string, atau nilai tak dikenal', () => {
    for (const err of [
      undefined,
      null,
      'string biasa',
      {},
      { pesan: '' },
      { pesan: '   ' },
      { pesan: 42 },
    ]) {
      expect(pesanError(err, 'cadangan')).toBe('cadangan')
    }
  })
})

describe('escapeCsvCell', () => {
  it('mencegah formula injection Excel dengan awalan tab', () => {
    for (const sel of ['=SUM(A1)', '+1', '-1', '@SUM(A1)', '\tfoo', '\r']) {
      expect(escapeCsvCell(sel)).toBe(`\t${sel}`)
    }
    expect(escapeCsvCell('=HYPERLINK("a","b")')).toBe(
      '"\t=HYPERLINK(""a"",""b"")"',
    )
  })

  it('membungkus sel berisi koma, kutip ganda, atau baris baru sesuai RFC 4180', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"')
    expect(escapeCsvCell('a"b')).toBe('"a""b"')
    expect(escapeCsvCell('a\nb')).toBe('"a\nb"')
    expect(escapeCsvCell('Selesai')).toBe('Selesai')
    expect(escapeCsvCell(42)).toBe('42')
  })
})

describe('formatNamaSection', () => {
  it('merapikan slug dan camelCase bawaan menjadi judul bahasa Indonesia', () => {
    expect(formatNamaSection('keluargaInfo')).toBe('Info Keluarga')
    expect(formatNamaSection('anggota')).toBe('Anggota')
    expect(formatNamaSection('ibu-hamil')).toBe('Ibu Hamil')
    expect(formatNamaSection('bersalin-nifas')).toBe('Bersalin & Nifas')
    expect(formatNamaSection('tbc')).toBe('TBC')
    expect(formatNamaSection('pemeriksaan_lanjutan')).toBe(
      'Pemeriksaan Lanjutan',
    )
    expect(formatNamaSection('Data Tambahan')).toBe('Data Tambahan')
  })
})
