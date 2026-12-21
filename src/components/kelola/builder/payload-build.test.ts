import { describe, expect, it } from 'vitest'
import { normalisasiPayloadBuild } from './payload-build'
import type { DraftField, DraftFormDocument, DraftSection } from './types'
import { SUMBER_SUGGEST } from '@/lib/service/form-builder/sumber-opsi'

function buatSection(partial: Partial<DraftSection> = {}): DraftSection {
  return {
    id: 's1',
    clientId: 's1',
    nama: 'S',
    deskripsi: null,
    aktif: true,
    ...partial,
  }
}

function buatField(partial: Partial<DraftField> = {}): DraftField {
  return {
    id: 'f1',
    clientId: 'f1',
    sectionClientId: 's1',
    nama: 'f1',
    label: 'F1',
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

function buatDokumen(
  dokumen: Partial<DraftFormDocument> = {},
): DraftFormDocument {
  return {
    formVersionId: 'fv-1',
    sections: [buatSection()],
    fields: [],
    ...dokumen,
  }
}

describe('normalisasiPayloadBuild', () => {
  it('trim teks section/field/opsi, fallback label opsi ke value, dan hitung urutan per indeks', () => {
    const payload = normalisasiPayloadBuild(
      buatDokumen({
        sections: [
          buatSection({ nama: '  Identitas  ', deskripsi: '  ket  ' }),
        ],
        fields: [
          buatField({
            nama: '  pilihan  ',
            label: '  Pilihan  ',
            tipe: 'select',
            placeholder: '  isi  ',
            deskripsi: '  hint  ',
            opsi: [
              { clientId: 'o1', value: '  A  ', label: '   ', aktif: true },
              { clientId: 'o2', value: 'B', label: ' B Label ', aktif: false },
            ],
          }),
        ],
      }),
    )

    expect(payload.sections[0]).toMatchObject({
      nama: 'Identitas',
      deskripsi: 'ket',
    })
    expect(payload.fields[0]).toMatchObject({
      nama: 'pilihan',
      label: 'Pilihan',
      placeholder: 'isi',
      deskripsi: 'hint',
      opsi: [
        { value: 'A', label: 'A', urutan: 0, aktif: true },
        { value: 'B', label: 'B Label', urutan: 1, aktif: false },
      ],
    })
  })

  it('mengosongkan optionSourceKey untuk SUMBER_SUGGEST dan mempertahankan sumber lain', () => {
    const payload = normalisasiPayloadBuild(
      buatDokumen({
        fields: [
          buatField({
            clientId: 'f1',
            optionSourceType: SUMBER_SUGGEST,
            optionSourceKey: 'saran_kunci',
          }),
          buatField({
            clientId: 'f2',
            tipe: 'select',
            optionSourceType: 'users',
            optionSourceKey: 'petugas',
          }),
        ],
      }),
    )

    expect(payload.fields[0]?.optionSourceKey).toBeNull()
    expect(payload.fields[1]?.optionSourceKey).toBe('petugas')
  })

  it('menurunkan nama field dan key opsi camelCase dari label saat dikosongkan', () => {
    const payload = normalisasiPayloadBuild(
      buatDokumen({
        fields: [
          buatField({
            nama: '   ',
            label: 'Tekanan darah',
            tipe: 'radio',
            opsi: [
              {
                clientId: 'o1',
                value: '',
                label: 'Darah Banget',
                aktif: true,
              },
              {
                clientId: 'o2',
                value: 'kustomKey',
                label: 'Kustom Label',
                aktif: true,
              },
            ],
          }),
        ],
      }),
    )

    expect(payload.fields[0]).toMatchObject({
      nama: 'tekananDarah',
      label: 'Tekanan darah',
      opsi: [
        { value: 'darahBanget', label: 'Darah Banget', urutan: 0, aktif: true },
        { value: 'kustomKey', label: 'Kustom Label', urutan: 1, aktif: true },
      ],
    })
  })

  it('memberi default array kosong untuk rules dan meneruskan rules bila ada', () => {
    const tanpaRules = normalisasiPayloadBuild(buatDokumen())
    expect(tanpaRules.rulesAutofill).toEqual([])
    expect(tanpaRules.rulesVisibilitas).toEqual([])

    const denganRules = normalisasiPayloadBuild(
      buatDokumen({
        rulesAutofill: [
          {
            id: 'auto',
            triggerFieldId: 'f1',
            targetFieldId: 'f2',
            sumber: 'warga',
            kolom: 'nik',
            transform: 'nik',
            mode: 'isi_kosong',
            aktif: true,
            urutan: 0,
          },
        ],
        rulesVisibilitas: [
          {
            id: 'vis',
            triggerFieldId: 'f1',
            targetType: 'field',
            targetId: 'f2',
            operator: 'eq',
            nilaiAcuan: 'Ya',
            aktif: true,
            urutan: 0,
          },
        ],
      }),
    )
    expect(denganRules.rulesAutofill).toHaveLength(1)
    expect(denganRules.rulesVisibilitas).toHaveLength(1)
  })
})
