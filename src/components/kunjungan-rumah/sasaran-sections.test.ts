import { describe, expect, it } from 'vitest'
import { createDefaultKunjunganRumahTemplates } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'
import {
  kelompokkanCentangSasaran,
  kelompokkanIsianSasaran,
} from './sasaran-sections'

describe('kelompokkanIsianSasaran', () => {
  const templates = createDefaultKunjunganRumahTemplates()

  it('memisahkan K1-K6, kelas ibu, dan skrining jiwa pada Ibu Hamil', () => {
    const tpl = templates.sasaran['ibu-hamil']
    const kolom = tpl.fields.filter((f) => f.section === 'sasaran:kolom')
    const bools = tpl.fields.filter((f) => f.section === 'sasaran:bools')
    const { subbagian } = kelompokkanIsianSasaran(
      'ibu-hamil',
      kolom,
      bools,
      tpl.layoutGroups,
    )

    expect(subbagian.map((s) => s.title)).toEqual([
      'Pemeriksaan Kehamilan K1',
      'Pemeriksaan Kehamilan K2',
      'Pemeriksaan Kehamilan K3',
      'Pemeriksaan Kehamilan K4',
      'Pemeriksaan Kehamilan K5',
      'Pemeriksaan Kehamilan K6',
      'Kelas Ibu Hamil',
      'Skrining Kesehatan Jiwa',
      'Edukasi & Tindak Lanjut',
    ])
    expect(subbagian[0]?.fields.map((f) => f.label)).toEqual([
      'Tempat',
      'Tanggal',
      'Petugas',
    ])
  })

  it('memisahkan TD, Gula Darah, Skrining Jiwa, dan Geriatri pada Lansia', () => {
    const tpl = templates.sasaran.lansia
    const kolom = tpl.fields.filter((f) => f.section === 'sasaran:kolom')
    const bools = tpl.fields.filter((f) => f.section === 'sasaran:bools')
    const { subbagian, sisaBools } = kelompokkanIsianSasaran(
      'lansia',
      kolom,
      bools,
      tpl.layoutGroups,
    )

    expect(subbagian.map((s) => s.title)).toEqual([
      'Tekanan Darah (TD)',
      'Gula Darah (DM)',
      'Skrining Kesehatan Jiwa',
      'Skrining Geriatri',
      'Perilaku & Edukasi',
    ])
    expect(subbagian[0]?.fields.map((f) => f.id)).toEqual(['tdDiagnosaTgl'])
    expect(subbagian[0]?.subgroups.map((g) => g.title)).toEqual([
      'Pemeriksaan 1 tahun terakhir',
    ])
    expect(subbagian[0]?.subgroups[0]?.fields.map((f) => f.label)).toEqual([
      'Tanggal',
      'Tempat',
      'Hasil',
    ])
    expect(subbagian[0]?.checks.map((c) => c.id)).toEqual([
      'tdAdaObat',
      'tdMinum24',
    ])
    expect(subbagian[1]?.fields.map((f) => f.id)).toEqual(['gdDiagnosaTgl'])
    expect(subbagian[1]?.subgroups.map((g) => g.title)).toEqual([
      'Pemeriksaan 1 tahun terakhir',
      'Pemeriksaan 1 bulan terakhir',
    ])
    expect(subbagian[1]?.subgroups[1]?.fields.map((f) => f.label)).toEqual([
      'Tanggal',
      'Tempat',
      'Hasil',
    ])
    expect(subbagian[1]?.checks.map((c) => c.id)).toEqual([
      'gdAdaObat',
      'gdMinum24',
    ])
    expect(subbagian[3]?.subgroups.map((g) => g.title)).toEqual([
      'AKS (Aktivitas Kehidupan Sehari-hari)',
      'SKILAS',
    ])
    expect(sisaBools.map((b) => b.id)).toEqual(['suhu'])
  })

  it('menempatkan PTM usia >= 15 tahun ke subbagian sendiri pada Remaja', () => {
    const tpl = templates.sasaran.remaja
    const kolom = tpl.fields.filter((f) => f.section === 'sasaran:kolom')
    const bools = tpl.fields.filter((f) => f.section === 'sasaran:bools')
    const { subbagian } = kelompokkanIsianSasaran(
      'remaja',
      kolom,
      bools,
      tpl.layoutGroups,
    )

    const ptm = subbagian.find((s) => s.key === 'ptm-15')
    expect(ptm?.title).toBe('PTM (Usia ≥ 15 tahun)')
    expect(ptm?.fields.map((f) => f.label)).toEqual([
      'Hasil tekanan darah',
      'Hasil gula darah',
    ])
    expect(ptm?.checks.map((c) => c.id)).toEqual(['ptmTdCek', 'ptmGdCek'])
  })
})

describe('kelompokkanCentangSasaran', () => {
  const templates = createDefaultKunjunganRumahTemplates()

  it('mengelompokkan imunisasi per usia dan memisahkan PMBA pada Balita', () => {
    const bools = templates.sasaran.balita.fields.filter(
      (f) => f.section === 'sasaran:bools',
    )
    const hasil = kelompokkanCentangSasaran(bools)

    expect(hasil.umum.map((f) => f.id)).toEqual(['suhu', 'bukuKia'])
    expect(hasil.imunisasi.map((g) => g.title)).toEqual([
      'Usia 0 bulan',
      'Usia 1 bulan',
      'Usia 2 bulan',
      'Usia 3 bulan',
      'Usia 4 bulan',
      'Usia 9 bulan',
      'Usia 10 bulan',
      'Usia 12 bulan',
      'Usia 18 bulan',
    ])
    expect(hasil.imunisasi[0]?.fields.map((f) => f.label)).toEqual([
      'Hepatitis B (0-24 jam)',
      'BCG',
      'Polio Tetes 1',
    ])
    expect(hasil.pmba.map((f) => f.label)).toEqual([
      'Makanan pokok',
      'Protein hewani',
      'Protein nabati',
      'Lemak',
      'Buah-sayur',
    ])
  })
})
