import { describe, expect, it } from 'vitest'
import type { BarisPrioritas } from '@/lib/prioritas/prioritas'
import { hitungPrioritasKelurahan } from './prioritas-kelurahan'
import type { KunjunganPrioritas, WargaKelurahan } from './prioritas-kelurahan'

const NIK = (n: number) => String(n).padStart(16, '2')

const master: BarisPrioritas[] = [
  { id: 1, kode: 'TB', nama: 'TB', urutan: 1, aktif: true },
  { id: 2, kode: 'Stunting', nama: 'Stunting', urutan: 2, aktif: true },
]

const warga = (
  nik: string,
  nama: string,
  kelurahan: string,
  namaKk?: string,
): WargaKelurahan => ({ nik, nama, kelurahan, ref: `ref-${nik}`, namaKk })

const kunjungan = (nik: string, prioritas: string[]): KunjunganPrioritas => ({
  nik,
  tanggal: '2026-02-01',
  waktuSimpan: '2026-02-01T08:00:00.000Z',
  anggota: [{ id: 'a1', nik, nama: `Warga ${nik}` }],
  penilaian: [{ anggotaId: 'a1', prioritas }],
})

/**
 * Guard test untuk risiko data/payload dari review cascading prioritas:
 * 1. Konsistensi kelurahan kosong vs 'Tidak diketahui' agar kunci KK tidak bentrok.
 * 2. Tidak ada duplikasi payload anggotaKk O(N×K×M) per warga dan per prioritas.
 */
describe('guard risiko prioritas-kelurahan', () => {
  it('kelurahan kosong dan "Tidak diketahui" dengan namaKk sama tidak menghasilkan kelompokKk yang terpecah', () => {
    const [a, b] = [NIK(1), NIK(2)]
    const hasil = hitungPrioritasKelurahan({
      warga: [
        warga(a, 'Budi', '', 'Budi'),
        warga(b, 'Ani', 'Tidak diketahui', 'Budi'),
      ],
      dikunjungi: [a, b],
      kunjungan: [kunjungan(a, ['TB']), kunjungan(b, ['TB'])],
      daftarPrioritas: master,
      batasWarga: Number.POSITIVE_INFINITY,
    })

    const tb = hasil
      .find((h) => h.kelurahan === 'Tidak diketahui')
      ?.prioritas.find((p) => p.kode === 'TB')

    expect(tb?.warga).toHaveLength(2)
    // Keduanya berada pada kelurahan output yang sama ('Tidak diketahui') dan namaKk sama,
    // sehingga harus berakhir dalam satu kelompokKk yang memuat keduanya.
    expect(tb?.kelompokKk).toHaveLength(1)
    expect(tb?.kelompokKk[0]?.anggota.map((x) => x.ref).sort()).toEqual(
      [`ref-${a}`, `ref-${b}`].sort(),
    )
  })

  it('tidak menduplikasi anggota non-prioritas berulang kali ke setiap item warga/prioritas (mencegah bloat O(N×K×M))', () => {
    const anggotaTanpaPrioritas = NIK(10)
    const daftarWarga = [
      warga(NIK(1), 'Kepala', 'Mayangan', 'Kepala'),
      warga(NIK(2), 'Istri', 'Mayangan', 'Kepala'),
      warga(NIK(3), 'Anak 1', 'Mayangan', 'Kepala'),
      warga(NIK(4), 'Anak 2', 'Mayangan', 'Kepala'),
      warga(anggotaTanpaPrioritas, 'Anak 3', 'Mayangan', 'Kepala'),
    ]
    const hasil = hitungPrioritasKelurahan({
      warga: daftarWarga,
      dikunjungi: daftarWarga.map((w) => w.nik),
      kunjungan: [
        kunjungan(NIK(1), ['TB', 'Stunting']),
        kunjungan(NIK(2), ['TB', 'Stunting']),
        kunjungan(NIK(3), ['TB', 'Stunting']),
      ],
      daftarPrioritas: master,
      batasWarga: Number.POSITIVE_INFINITY,
    })

    const json = JSON.stringify(hasil)
    const kemunculan = json.split(`ref-${anggotaTanpaPrioritas}`).length - 1
    // Anggota yang tidak punya prioritas tidak boleh terserialisasi 6x (3 warga × 2 prioritas);
    // maksimal 1x per kelurahan (atau 1x per prioritas yang memuat KK tersebut = 2).
    expect(kemunculan).toBeLessThanOrEqual(2)
  })
})
