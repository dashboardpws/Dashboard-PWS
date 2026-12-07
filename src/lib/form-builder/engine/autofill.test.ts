import { describe, expect, it } from 'vitest'
import { terapkanAutofill } from './autofill'
import type { KonteksAutofill, RuleAutofill } from './types'

function buatRule(partial: Partial<RuleAutofill> = {}): RuleAutofill {
  return {
    id: 'r1',
    triggerFieldId: 'cari_warga',
    targetFieldId: 'nik',
    sumber: 'warga',
    kolom: 'nik',
    transform: 'nik',
    mode: 'isi_kosong',
    aktif: true,
    urutan: 0,
    ...partial,
  }
}

describe('terapkanAutofill', () => {
  it('isi_kosong hanya mengisi field kosong, timpa menimpa nilai lama, dan transform nik menghapus spasi', () => {
    const konteks: KonteksAutofill = {
      wargaTerpilih: { nik: '3201 2345 6789 0123' },
    }

    const isiBaru = terapkanAutofill({
      answers: { nik: '  ' },
      rules: [buatRule({ mode: 'isi_kosong' })],
      konteks,
    })
    expect(isiBaru.changed).toBe(true)
    expect(isiBaru.answersBaru.nik).toBe('3201234567890123')
    expect(isiBaru.appliedTargets).toEqual(['nik'])

    const tahan = terapkanAutofill({
      answers: { nik: '9999999999999999' },
      rules: [buatRule({ mode: 'isi_kosong' })],
      konteks,
    })
    expect(tahan.changed).toBe(false)
    expect(tahan.answersBaru.nik).toBe('9999999999999999')

    const timpa = terapkanAutofill({
      answers: { nik: '9999999999999999' },
      rules: [buatRule({ mode: 'timpa' })],
      konteks,
    })
    expect(timpa.changed).toBe(true)
    expect(timpa.answersBaru.nik).toBe('3201234567890123')
  })

  it('mendukung nested path tanpa menghapus properti tetangga', () => {
    const result = terapkanAutofill({
      answers: {
        info: { namaKK: 'Budi', nik: '' },
        sanitasi: { jambanSaniter: 'ada' },
      },
      rules: [buatRule({ targetFieldId: 'info.nik' })],
      konteks: { wargaTerpilih: { nik: '3201234567890123' } },
    })

    expect(result.changed).toBe(true)
    expect(result.answersBaru).toEqual({
      info: { namaKK: 'Budi', nik: '3201234567890123' },
      sanitasi: { jambanSaniter: 'ada' },
    })
  })

  it('mengambil sumber anggota pertama dan memetakan alias kolom snake_case warga', () => {
    const result = terapkanAutofill({
      answers: { nama_anggota: '', nama_warga: '' },
      rules: [
        buatRule({
          id: 'r1',
          targetFieldId: 'nama_anggota',
          sumber: 'anggota',
          kolom: 'nama',
          transform: 'teks',
        }),
        buatRule({
          id: 'r2',
          targetFieldId: 'nama_warga',
          sumber: 'warga',
          kolom: 'nama_art',
          transform: 'teks',
        }),
      ],
      konteks: {
        wargaTerpilih: { nik: '3201', namaArt: 'Siti' },
        anggotaKeluarga: [
          { nik: '111', nama: 'Ani', hubungan: 'Anak' },
          { nik: '222', nama: 'Budi', hubungan: 'Suami' },
        ],
      },
    })

    expect(result.answersBaru).toEqual({
      nama_anggota: 'Ani',
      nama_warga: 'Siti',
    })
  })

  it('hanya memproses rule aktif yang cocok dengan triggerFieldId jika diberikan', () => {
    const result = terapkanAutofill({
      answers: { nik: '', nama: '', nonaktif: '' },
      rules: [
        buatRule({
          id: 'r1',
          triggerFieldId: 'cari_warga',
          targetFieldId: 'nik',
        }),
        buatRule({
          id: 'r2',
          triggerFieldId: 'lain',
          targetFieldId: 'nama',
          kolom: 'namaArt',
          transform: 'teks',
        }),
        buatRule({
          id: 'r3',
          triggerFieldId: 'cari_warga',
          targetFieldId: 'nonaktif',
          aktif: false,
        }),
      ],
      konteks: { wargaTerpilih: { nik: '123', namaArt: 'Test' } },
      triggerFieldId: 'cari_warga',
    })

    expect(result.answersBaru).toEqual({ nik: '123', nama: '', nonaktif: '' })
  })
})
