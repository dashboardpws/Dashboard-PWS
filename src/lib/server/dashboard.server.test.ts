import { describe, expect, it, vi } from 'vitest'
import { hitungPrioritasKelurahan } from '@/lib/dashboard/prioritas-kelurahan'
import { kelurahanStatDari } from './dashboard.server'

// Mock modul server DB agar pengujian unit fungsi murni kelurahanStatDari berjalan tanpa koneksi Postgres.
vi.mock('./sasaran.server', () => ({
  querySurveyStatsByNik: vi.fn(),
  queryWargaImportUntukCakupan: vi.fn(),
}))

const NIK = (n: number) => String(n).padStart(16, '3')

describe('kelurahanStatDari', () => {
  it('mencegah penghitungan ganda NIK duplikat dan memprioritaskan kelurahan hasil koreksi warga_sudah_diperiksa', () => {
    const [nikPindah, nikDuplikat, nikBelum] = [NIK(1), NIK(2), NIK(3)]

    const wargaImport = [
      // NIK 1 awalnya di Mayangan pada tabel import, lalu dikoreksi kader ke Trajeng saat kunjungan.
      { nik: nikPindah, kelurahan: 'Mayangan' },
      // NIK 2 muncul dua kali pada tabel import dengan variasi apostrof.
      { nik: nikDuplikat, kelurahan: "Tamba'an" },
      { nik: nikDuplikat, kelurahan: 'Tambaan' },
      { nik: nikBelum, kelurahan: 'Mayangan' },
      // Baris import tanpa NIK tetap masuk denominator populasi.
      { nik: null, kelurahan: 'Mayangan' },
    ]
    const wargaDiperiksa = [
      {
        nik: nikPindah,
        nama: 'Budi',
        kelurahan: 'Trajeng',
        ref: 'ref-1',
      },
      {
        nik: nikDuplikat,
        nama: 'Siti',
        kelurahan: "Tamba'an",
        ref: 'ref-2',
      },
    ]
    const stats = [{ nik: nikPindah }, { nik: nikDuplikat }]

    const cakupan = kelurahanStatDari(wargaImport, stats, wargaDiperiksa)
    const prioritas = hitungPrioritasKelurahan({
      warga: wargaDiperiksa,
      dikunjungi: stats.map((s) => s.nik),
      kunjungan: [],
      daftarPrioritas: [],
      populasiKelurahan: cakupan,
    })

    const byName = new Map(cakupan.map((c) => [c.name, c]))
    expect(byName.get('Trajeng')).toMatchObject({ total: 1, dikunjungi: 1 })
    expect(byName.get("Tamba'an")).toMatchObject({ total: 1, dikunjungi: 1 })
    expect(byName.get('Mayangan')).toMatchObject({ total: 2, dikunjungi: 0 })

    // Pastikan setiap kelurahan di kartu cakupan memiliki total & dikunjungi yang identik dengan Kelurahan View.
    for (const c of cakupan) {
      const p = prioritas.find((item) => item.kelurahan === c.name)
      expect(p).toBeDefined()
      expect(p?.total).toBe(c.total)
      expect(p?.dikunjungi).toBe(c.dikunjungi)
      expect(p?.belumDikunjungi).toBe(c.total - c.dikunjungi)
    }
  })
})
