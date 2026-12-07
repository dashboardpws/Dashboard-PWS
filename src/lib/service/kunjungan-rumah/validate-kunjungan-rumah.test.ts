import { describe, expect, it } from 'vitest'
import { createDefaultKunjunganRumahTemplates } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'
import { validateKunjunganRumah } from './validate-kunjungan-rumah'
import { validInput } from './kunjungan-rumah.fixture'

const templates = createDefaultKunjunganRumahTemplates()

describe('validateKunjunganRumah', () => {
  it('lolos untuk isian minimal valid, termasuk tanpa foto dokumentasi', () => {
    expect(validateKunjunganRumah(validInput())).toEqual({
      ok: true,
      invalid: {},
    })

    const tanpaFoto = validInput()
    tanpaFoto.fotos = []
    expect(validateKunjunganRumah(tanpaFoto)).toEqual({
      ok: true,
      invalid: {},
    })
  })

  it('menolak info wajib kosong, petugas kosong, tanpa anggota, dan tanpa penilaian', () => {
    const input = validInput()
    input.info.tglPengumpulan = ''
    input.info.posyandu = ''
    input.info.petugasId = ' '
    input.anggota = []
    input.penilaian = []
    input.ttd = ''
    const { ok, invalid } = validateKunjunganRumah(input)
    expect(ok).toBe(false)
    expect(invalid).toMatchObject({
      tgl: true,
      posyandu: true,
      petugasId: true,
      anggota: true,
      penilaian: true,
      ttd: true,
    })
  })

  it('menolak NIK sasaran/anggota tidak 16 digit dan NIK anggota duplikat', () => {
    const nikSasaran = validInput()
    nikSasaran.info.nik = '123'
    expect(validateKunjunganRumah(nikSasaran).invalid.nik).toBe(true)

    const dup = validInput()
    dup.anggota = [
      { ...dup.anggota[0]!, id: 'a1' },
      { ...dup.anggota[0]!, id: 'a2' },
    ]
    expect(validateKunjunganRumah(dup).invalid['nik:a2']).toBe(true)

    const nikAnggota = validInput()
    nikAnggota.anggota[0]!.nik = '123'
    expect(validateKunjunganRumah(nikAnggota).invalid['nik:a1']).toBe(true)
  })

  it('mewajibkan jadwal saat hasil kontrol ulang dan menolak hasil di luar opsi', () => {
    const input = validInput()
    input.hasil = templates.hasilOpsi[1]!
    input.jadwal = ''
    expect(validateKunjunganRumah(input)).toEqual({
      ok: false,
      invalid: { jadwal: true },
    })
    input.jadwal = '2026-03-01'
    expect(validateKunjunganRumah(input).ok).toBe(true)

    input.hasil = 'Hasil fiktif'
    expect(validateKunjunganRumah(input).invalid.hasil).toBe(true)
  })

  // Kolom `pekerjaan` di `data_warga` hanya ada di baris anggota, jadi form harus
  // punya anggota dengan NIK yang sama persis dengan NIK sasaran utama.
  it('menolak jika tidak ada anggota ber-NIK sama dengan sasaran utama', () => {
    const input = validInput()
    input.anggota[0]!.nik = '3579011111111111'
    const { ok, invalid } = validateKunjunganRumah(input)
    expect(ok).toBe(false)
    expect(invalid.anggotaNik).toBe(true)
  })

  it('memvalidasi pekerjaan kepala keluarga termasuk label pendek yang dipetakan ke enum', () => {
    const input = validInput()
    input.anggota[0]!.pekerjaan = 'nelayanJV'
    expect(validateKunjunganRumah(input)).toEqual({
      ok: false,
      invalid: { 'pekerjaan:a1': true },
    })

    for (const label of ['Tidak bekerja', 'Swasta']) {
      input.anggota[0]!.pekerjaan = label
      expect(validateKunjunganRumah(input).ok).toBe(true)
    }
  })
})
