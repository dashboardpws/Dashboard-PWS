import { describe, expect, it } from 'vitest'
import {
  gabungPatchSanitasi,
  patchSanitasiDariRecordKR,
  patchSanitasiDariRiwayat,
  sanitasiDariRiwayat,
} from './sanitasi-dari-riwayat'
import type { Sanitasi } from '@/lib/kunjungan-rumah/models'

function kosong(): Sanitasi {
  return {
    jkn: false,
    jenisAir: '',
    jambanSaniter: '',
    ventilasi: false,
    odgj: false,
    tbc: false,
    hipertensi: false,
    dm: false,
  }
}

describe('sanitasiDariRiwayat', () => {
  it('mengembalikan null saat tidak ada baris riwayat atau semua kolom kosong', () => {
    expect(
      sanitasiDariRiwayat(false, { kepesertaanJkn: true }, kosong()),
    ).toBeNull()
    expect(
      sanitasiDariRiwayat(true, { kepesertaanJkn: null }, kosong()),
    ).toBeNull()
  })

  it('memetakan checkbox dan membiarkan kolom null tidak menimpa nilai yang sudah ada', () => {
    // `null` di tabel impor berarti "tidak diperiksa", bukan `false`.
    const hasil = sanitasiDariRiwayat(
      true,
      {
        kepesertaanJkn: null,
        diagnosisOdgj: false,
        diagnosisTbParu: true,
        diagnosisHipertensi: false,
      },
      { ...kosong(), jkn: true, odgj: true },
    )
    expect(hasil).toMatchObject({
      jkn: true,
      odgj: false,
      tbc: true,
      hipertensi: false,
    })
  })

  it('menormalisasi kapitalisasi/spasi dan mengosongkan nilai select tak dikenal', () => {
    const cocok = sanitasiDariRiwayat(
      true,
      {
        jenisJambanSaniter: '  plengseran/TERANG  ',
        jenisSumberAirTerlindung: '  Ledeng/PDAM  ',
      },
      kosong(),
    )
    expect(cocok).toMatchObject({
      jambanSaniter: 'Plengseran',
      jenisAir: 'Ledeng/PDAM',
    })

    const takDikenal = sanitasiDariRiwayat(
      true,
      {
        jenisJambanSaniter: ' septic tank ',
        jenisSumberAirTerlindung: 'air hujan',
      },
      { ...kosong(), jambanSaniter: 'Kloset', jenisAir: 'Sumur pompa' },
    )
    expect(takDikenal).toMatchObject({ jambanSaniter: '', jenisAir: '' })
  })

  it('mempertahankan field tanpa kolom impor dan field kustom', () => {
    const hasil = sanitasiDariRiwayat(
      true,
      { kepesertaanJkn: true },
      { ...kosong(), ventilasi: true, dm: true, airBersih: 'Ya' },
    )
    expect(hasil).toMatchObject({ ventilasi: true, dm: true, airBersih: 'Ya' })
  })
})

describe('patchSanitasiDariRecordKR', () => {
  it('hanya mengambil checkbox bernilai true termasuk ventilasi dan dm', () => {
    // `false` tidak bisa dibedakan dari belum disentuh, jadi tidak boleh menghapus `true` dari impor.
    const patch = patchSanitasiDariRecordKR({
      jkn: true,
      odgj: false,
      tbc: true,
      hipertensi: false,
      ventilasi: true,
      dm: true,
    })
    expect(patch).toEqual({ jkn: true, tbc: true, ventilasi: true, dm: true })
  })

  it('mengabaikan select kosong dan input bukan objek', () => {
    expect(
      patchSanitasiDariRecordKR({ jambanSaniter: '', jenisAir: '' }),
    ).toEqual({})
    expect(patchSanitasiDariRecordKR(null)).toEqual({})
    expect(patchSanitasiDariRecordKR(['Kloset'])).toEqual({})
  })
})

describe('gabungPatchSanitasi', () => {
  it('menggabungkan patch dengan prioritas sumber belakangan dan menjaga field lain', () => {
    const patchImpor = patchSanitasiDariRiwayat(true, {
      kepesertaanJkn: true,
      jenisJambanSaniter: 'Cemplung',
    })
    const patchKR = patchSanitasiDariRecordKR({
      jambanSaniter: 'Kloset',
      ventilasi: true,
    })
    const hasil = gabungPatchSanitasi(
      { ...kosong(), airBersih: 'Ya' },
      patchImpor,
      patchKR,
    )
    expect(hasil).toMatchObject({
      jkn: true,
      jambanSaniter: 'Kloset',
      ventilasi: true,
      airBersih: 'Ya',
    })
  })
})
