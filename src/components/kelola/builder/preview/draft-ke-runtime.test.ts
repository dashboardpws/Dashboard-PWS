import { describe, expect, it } from 'vitest'
import { draftKeRuntime } from './draft-ke-runtime'
import type {
  DraftField,
  DraftFormDocument,
  DraftSection,
} from '@/components/kelola/builder/types'

function section(
  partial: Partial<DraftSection> & { clientId: string },
): DraftSection {
  return {
    id: null,
    nama: 'Section',
    deskripsi: null,
    aktif: true,
    ...partial,
  }
}

function field(
  partial: Partial<DraftField> & { clientId: string },
): DraftField {
  return {
    id: null,
    sectionClientId: 's1',
    nama: 'nama_field',
    label: 'Label',
    tipe: 'text',
    wajib: false,
    aktif: true,
    placeholder: null,
    deskripsi: null,
    jumlahKolom: null,
    optionSourceType: null,
    optionSourceKey: null,
    opsi: [],
    ...partial,
  }
}

function documentOf(
  sections: DraftSection[],
  fields: DraftField[],
): DraftFormDocument {
  return { formVersionId: 'v1', sections, fields }
}

describe('draftKeRuntime', () => {
  it('membuang section/field nonaktif dan memisahkan field yatim aktif', () => {
    const hasil = draftKeRuntime(
      documentOf(
        [
          section({ clientId: 's1' }),
          section({ clientId: 's2', aktif: false }),
        ],
        [
          field({ clientId: 'f1', sectionClientId: 's1' }),
          field({ clientId: 'f2', sectionClientId: 's1', aktif: false }),
          // Field milik section nonaktif harus terbuang, bukan dianggap yatim.
          field({ clientId: 'f3', sectionClientId: 's2' }),
          field({ clientId: 'f9', sectionClientId: 's-hilang' }),
        ],
      ),
    )

    expect(hasil.sections).toHaveLength(1)
    expect(hasil.sections[0]!.fields.map((f) => [f.id, f.urutan])).toEqual([
      ['f1', 0],
    ])
    expect(hasil.fieldYatim.map((f) => f.id)).toEqual(['f9'])
  })

  it('menormalisasi fallback label dan urutan opsi', () => {
    const hasil = draftKeRuntime(
      documentOf(
        [section({ clientId: 's1', nama: '  ' })],
        [
          field({
            clientId: 'f1',
            nama: 'nama_fallback',
            label: ' ',
            tipe: 'select',
            opsi: [
              { clientId: 'o1', value: ' a ', label: '', aktif: true },
              { clientId: 'o2', value: 'b', label: ' B ', aktif: false },
            ],
          }),
          field({ clientId: 'f2', nama: ' ', label: '' }),
        ],
      ),
    )

    const [f1, f2] = hasil.sections[0]!.fields
    expect(hasil.sections[0]!.nama.length).toBeGreaterThan(0)
    expect(f1!.label).toBe('nama_fallback')
    expect(f1!.opsi).toEqual([
      { value: 'a', label: 'a', urutan: 0, aktif: true },
      { value: 'b', label: 'B', urutan: 1, aktif: false },
    ])
    expect(f2!.nama).toBe('')
    expect(f2!.label.length).toBeGreaterThan(0)
  })
})

describe('draftKeRuntime: sumber opsi', () => {
  it('me-resolve enum di klien sambil mempertahankan opsi statis', () => {
    const hasil = draftKeRuntime(
      documentOf(
        [section({ clientId: 's1' })],
        [
          field({
            clientId: 'f1',
            tipe: 'select',
            optionSourceType: 'enum',
            optionSourceKey: 'agama',
            opsi: [{ clientId: 'o1', value: 'Lokal', label: '', aktif: true }],
          }),
        ],
      ),
    )

    const f = hasil.sections[0]!.fields[0]!
    expect(f.opsiDinamis?.map((o) => o.value)).toContain('Islam')
    expect(f.sumberOpsiTidakDikenali).toBe(false)
    expect(f.sumberOpsiLabel).not.toBeNull()
    expect(f.opsi.map((o) => o.value)).toEqual(['Lokal'])
  })

  it('sumber butuh server membiarkan opsiDinamis null tanpa ditandai tak dikenal', () => {
    const hasil = draftKeRuntime(
      documentOf(
        [section({ clientId: 's1' })],
        [
          field({
            clientId: 'f1',
            tipe: 'select',
            optionSourceType: 'users',
            optionSourceKey: 'petugas',
          }),
        ],
      ),
    )

    const f = hasil.sections[0]!.fields[0]!
    expect(f.opsiDinamis).toBeNull()
    expect(f.sumberOpsiTidakDikenali).toBe(false)
    expect(f.sumberOpsiLabel).not.toBeNull()
  })

  it('sumber suggest mengisi saran dan opsiDinamis', () => {
    const hasil = draftKeRuntime(
      documentOf(
        [section({ clientId: 's1' })],
        [
          field({
            clientId: 'f1',
            optionSourceType: 'suggest',
            opsi: [
              { clientId: 'o1', value: 'Budi Santoso', label: '', aktif: true },
              {
                clientId: 'o2',
                value: 'Siti Aminah',
                label: 'Siti A.',
                aktif: true,
              },
            ],
          }),
        ],
      ),
    )

    const f = hasil.sections[0]!.fields[0]!
    expect(f.saran).toEqual(['Budi Santoso', 'Siti A.'])
    expect(f.opsiDinamis?.map((o) => o.value)).toEqual([
      'Budi Santoso',
      'Siti Aminah',
    ])
  })

  it('sumber cari_warga meneruskan kolom pencarian', () => {
    const hasil = draftKeRuntime(
      documentOf(
        [section({ clientId: 's1' })],
        [
          field({
            clientId: 'f1',
            optionSourceType: 'cari_warga',
            optionSourceKey: 'nik',
          }),
        ],
      ),
    )

    const f = hasil.sections[0]!.fields[0]!
    expect(f.cariWarga).toBe('nik')
    expect(f.opsiDinamis).toBeNull()
    expect(f.sumberOpsiTidakDikenali).toBe(false)
  })

  it('sumber tak dikenal ditandai tanpa mengisi opsiDinamis atau label', () => {
    const hasil = draftKeRuntime(
      documentOf(
        [section({ clientId: 's1' })],
        [
          field({
            clientId: 'f1',
            tipe: 'select',
            optionSourceType: 'entah',
            optionSourceKey: 'x',
          }),
        ],
      ),
    )

    const f = hasil.sections[0]!.fields[0]!
    expect(f.opsiDinamis).toBeNull()
    expect(f.sumberOpsiTidakDikenali).toBe(true)
    expect(f.sumberOpsiLabel).toBeNull()
  })
})
