import { describe, expect, it } from 'vitest'
import { SEMUA_TIPE_FIELD } from '@/lib/service/form-builder/validasi'
import type { TipeField } from '@/lib/service/form-builder/validasi'
import {
  aturanForm,
  FIELD_RECORD_LEGACY,
  namaTanpaPrefix,
  SECTION_PENYIMPANAN,
} from './aturan-form-bawaan'
import type { FieldBawaan, SectionBawaan } from './aturan-form-bawaan'
import { KODE_FORM_BAWAAN } from '@/lib/constants'
import { SASARAN_KEYS } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-form'

const KR = KODE_FORM_BAWAAN.kunjunganRumah
const S1 = 'sec-1'
const S2 = 'sec-2'
const PENYIMPANAN_ID = 'penyimpanan-id'
const SAR = SASARAN_KEYS[0]!

interface Draft {
  sections: SectionBawaan[]
  fields: FieldBawaan[]
}

interface Snap {
  sectionsLama: { id: string; nama: string }[]
  fieldsLama: {
    id: string
    sectionId: string
    nama: string
    tipe: TipeField
    bucket?: string | null
  }[]
}

function draftKr(ubah: (d: Draft) => void = () => {}): Draft & Snap {
  const sections: SectionBawaan[] = [
    { id: S1, nama: 'keluargaInfo' },
    { id: PENYIMPANAN_ID, nama: SECTION_PENYIMPANAN },
    { id: S2, nama: SAR },
  ]
  const fields: FieldBawaan[] = [
    {
      id: 'f-nik',
      sectionId: S1,
      nama: 'keluargaInfo::nik',
      tipe: 'text',
      bucket: null,
      optionSourceType: null,
      optionSourceKey: null,
    },
    {
      id: 'f-payload',
      sectionId: PENYIMPANAN_ID,
      nama: `${SECTION_PENYIMPANAN}::${FIELD_RECORD_LEGACY}`,
      tipe: 'group',
      bucket: null,
      optionSourceType: null,
      optionSourceKey: null,
    },
    {
      id: 'f-umur',
      sectionId: S2,
      nama: `${SAR}::umur`,
      tipe: 'number',
      bucket: 'identitas',
      optionSourceType: null,
      optionSourceKey: null,
    },
  ]
  const lama: Snap = {
    sectionsLama: sections.map((s) => ({ id: s.id ?? '', nama: s.nama })),
    fieldsLama: fields.map((f) => ({
      id: f.id ?? '',
      sectionId: f.sectionId ?? '',
      nama: f.nama,
      tipe: f.tipe,
      bucket: f.bucket ?? null,
    })),
  }
  const draft: Draft = { sections, fields }
  ubah(draft)
  return { ...draft, ...lama }
}

function jalankan(d: Draft & Snap, formKode: string | null = KR) {
  return aturanForm(formKode).validasiDraft(d)
}

function harusDitolak(d: Draft & Snap) {
  expect(jalankan(d)).toMatchObject({
    ok: false,
    kode: 'STRUKTUR_BAWAAN_DIKUNCI',
  })
}

describe('aturanForm(...).validasiDraft', () => {
  it('meloloskan draft kunjungan rumah yang utuh', () => {
    expect(jalankan(draftKr())).toEqual({ ok: true })
  })

  it('melewatkan validasi untuk form manual dan form bawaan yang belum dipetakan', () => {
    const rusak = draftKr((d) => {
      d.sections[0]!.nama = 'bebas'
      d.fields[0]!.tipe = 'textarea'
    })
    expect(jalankan(rusak, null)).toEqual({ ok: true })
    expect(jalankan(rusak, KODE_FORM_BAWAAN.kegiatan)).toEqual({ ok: true })
    expect(aturanForm(KODE_FORM_BAWAAN.kegiatan).kunciEditor).toEqual(
      aturanForm(null).kunciEditor,
    )
  })

  describe('section', () => {
    it('menerima penambahan dan penghapusan section generik beserta field-nya', () => {
      const tambah = draftKr((x) => {
        x.sections.push({
          id: 's-baru',
          nama: 'tambahan',
          sectionKind: 'form_generik',
        })
        x.fields.push({
          id: null,
          sectionId: 's-baru',
          nama: 'tambahan::catatan',
          tipe: 'text',
          optionSourceType: null,
          optionSourceKey: null,
        })
      })
      expect(jalankan(tambah)).toEqual({ ok: true })

      const hapus = jalankan({
        ...tambah,
        sectionsLama: [
          ...tambah.sectionsLama,
          { id: 's-baru', nama: 'tambahan' },
        ],
        sections: tambah.sections.filter((s) => s.id !== 's-baru'),
        fields: tambah.fields.filter((f) => f.sectionId !== 's-baru'),
      })
      expect(hapus).toEqual({ ok: true })
    })

    it('menolak rename dan penghapusan section bawaan', () => {
      harusDitolak(
        draftKr((x) => {
          x.sections[0]!.nama = 'infoKeluarga'
        }),
      )
      harusDitolak(draftKr((x) => x.sections.splice(2, 1)))
    })

    it('menolak section baru non-generik, id asing, atau nama section bawaan', () => {
      harusDitolak(
        draftKr((x) => {
          x.sections.push({
            id: null,
            nama: 'bagian-baru',
            sectionKind: 'sasaran',
          })
        }),
      )
      harusDitolak(
        draftKr((x) => {
          x.sections[0]!.id = 'id-dari-versi-lain'
        }),
      )
      harusDitolak(
        draftKr((x) => {
          x.sections.push({
            id: null,
            nama: 'keluargaInfo',
            sectionKind: 'form_generik',
          })
        }),
      )
    })
  })

  describe('field & bucket', () => {
    it('menolak perubahan nama, pemindahan section, perubahan bucket, dan perubahan tipe field lama', () => {
      harusDitolak(
        draftKr((x) => {
          x.fields[0]!.nama = 'keluargaInfo::nikBaru'
        }),
      )
      harusDitolak(
        draftKr((x) => {
          x.fields[0]!.sectionId = S2
          x.fields[0]!.bucket = 'identitas'
        }),
      )
      harusDitolak(
        draftKr((x) => {
          x.fields[2]!.bucket = 'kolom'
        }),
      )
      harusDitolak(
        draftKr((x) => {
          x.fields[0]!.tipe = 'number'
        }),
      )
    })

    it('menerima nama field lama dalam bentuk pendek maupun ber-prefix', () => {
      const d = draftKr((x) => {
        x.fields[0]!.nama = 'nik'
      })
      expect(jalankan(d)).toEqual({ ok: true })
    })

    it('menolak tipe tak didukung, field group ekstra, dan penghapusan record_legacy', () => {
      harusDitolak(
        draftKr((x) => {
          x.fields.push({
            id: null,
            sectionId: S1,
            nama: 'keluargaInfo::catatan',
            tipe: 'textarea',
            optionSourceType: null,
            optionSourceKey: null,
          })
        }),
      )
      harusDitolak(
        draftKr((x) => {
          x.fields.push({
            id: 'f-grup',
            sectionId: S1,
            nama: 'keluargaInfo::blok',
            tipe: 'group',
            optionSourceType: null,
            optionSourceKey: null,
          })
        }),
      )
      harusDitolak(
        draftKr((x) => {
          x.fields.splice(1, 1)
        }),
      )
    })

    it('menolak optionSourceType dan menegakkan aturan bucket antara section sasaran vs biasa', () => {
      harusDitolak(
        draftKr((x) => {
          x.fields[0]!.optionSourceType = 'users'
        }),
      )
      // Memakai field baru karena field lama tertangkap lebih dulu oleh kunci bucket.
      harusDitolak(
        draftKr((x) => {
          x.fields.push({
            id: null,
            sectionId: S2,
            nama: 'baru',
            tipe: 'text',
            bucket: null,
            optionSourceType: null,
            optionSourceKey: null,
          })
        }),
      )
      harusDitolak(
        draftKr((x) => {
          x.fields.push({
            id: null,
            sectionId: S2,
            nama: 'baru',
            tipe: 'text',
            bucket: 'entah',
            optionSourceType: null,
            optionSourceKey: null,
          })
        }),
      )
      harusDitolak(
        draftKr((x) => {
          x.fields.push({
            id: null,
            sectionId: S1,
            nama: 'baru',
            tipe: 'text',
            bucket: 'identitas',
            optionSourceType: null,
            optionSourceKey: null,
          })
        }),
      )
      expect(
        jalankan(
          draftKr((x) => {
            x.fields.push({
              id: null,
              sectionId: S2,
              nama: 'baru-sah',
              tipe: 'text',
              bucket: 'kolom',
              optionSourceType: null,
              optionSourceKey: null,
            })
          }),
        ),
      ).toEqual({ ok: true })
    })
  })

  describe('kunciEditor & nama field', () => {
    it('menandai field penyimpan data dalam bentuk pendek maupun ber-prefix', () => {
      const k = aturanForm(KR).kunciEditor
      expect(k.namaFieldTidakBolehDihapus('record_legacy')).toBe(true)
      expect(k.namaFieldTidakBolehDihapus('penyimpanan::record_legacy')).toBe(
        true,
      )
      expect(k.namaFieldTidakBolehDihapus('nik')).toBe(false)
    })

    it('mengizinkan tambah/hapus section generik namun melindungi section bawaan dan membatasi aturan', () => {
      const k = aturanForm(KR).kunciEditor
      expect(k.tambahSection).toBe(false)
      expect(k.sectionTidakBolehDihapus('keluargaInfo')).toBe(true)
      expect(k.sectionTidakBolehDihapus('tambahan')).toBe(false)
      expect(k.sectionAturanDidukung?.has('keluargaInfo')).toBe(true)
      expect(k.sectionAturanDidukung?.has('sanitasi')).toBe(true)
      expect(k.sectionAturanDidukung?.has('anggota')).toBe(false)
      expect(k.catatanAturan).toBeTruthy()
    })

    it('daftar tipe di editor sama persis dengan yang diterima server', () => {
      const k = aturanForm(KR).kunciEditor
      for (const tipe of SEMUA_TIPE_FIELD) {
        const d = draftKr((x) => {
          x.fields.push({
            id: null,
            sectionId: S2,
            nama: `uji_${tipe}`,
            tipe,
            bucket: 'identitas',
            optionSourceType: null,
            optionSourceKey: null,
          })
        })
        expect(k.tipe?.has(tipe) === true).toBe(jalankan(d).ok)
      }
    })

    it('namaTanpaPrefix melepas prefix section dan mempertahankan nama polos', () => {
      expect(namaTanpaPrefix('keluargaInfo::nik')).toBe('nik')
      expect(namaTanpaPrefix('nik')).toBe('nik')
    })
  })
})
