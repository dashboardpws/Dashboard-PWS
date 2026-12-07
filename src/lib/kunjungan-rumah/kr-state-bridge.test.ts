import { describe, expect, it } from 'vitest'
import { initialKunjunganRumahState } from './store/kunjungan-rumah-reducer'
import { createDefaultKunjunganRumahTemplates } from './template/kunjungan-rumah-templates'
import type { KrFieldBinding } from './kr-state-bridge'
import {
  answersToKrState,
  bersihkanFieldTersembunyiKR,
  buatKrFieldBindings,
  evaluasiVisibilitasKR,
  krStateToAnswers,
  templateTerlihatKR,
  terapkanAutofillKeStateKR,
} from './kr-state-bridge'

describe('bridge state Form KR', () => {
  const bindings: KrFieldBinding[] = [
    { fieldId: 'field-nik', path: 'info.nik' },
    { fieldId: 'field-nama-kk', path: 'info.namaKK' },
    { fieldId: 'field-jkn', path: 'sanitasi.jkn' },
  ]

  it('membuat binding hanya untuk field info dan sanitasi yang punya runtimeId', () => {
    const templates = createDefaultKunjunganRumahTemplates()
    templates.keluargaInfo[0]!.runtimeId = 'field-tanggal'
    templates.keluargaInfo[0]!.runtimeSectionId = 'section-info'
    templates.sanitasi[0]!.runtimeId = 'field-jkn'
    templates.sanitasi[0]!.runtimeSectionId = 'section-sanitasi'

    expect(buatKrFieldBindings(templates)).toEqual([
      {
        fieldId: 'field-tanggal',
        path: 'info.tglPengumpulan',
        sectionId: 'section-info',
      },
      {
        fieldId: 'field-jkn',
        path: 'sanitasi.jkn',
        sectionId: 'section-sanitasi',
      },
    ])
  })

  it('memetakan state <-> answers lewat UUID tanpa merusak field legacy tetangga', () => {
    const state = initialKunjunganRumahState()
    state.info.nik = '3201234567890123'
    state.info.namaKK = 'Keluarga Lama'
    state.sanitasi.ventilasi = true
    state.hasil = 'Perlu kontrol'
    state.fotos = [
      { id: 'foto-1', name: 'rumah.jpg', caption: 'Rumah', takenAt: '' },
    ]

    const answers = krStateToAnswers(state, bindings)
    expect(answers['field-nik']).toBe('3201234567890123')
    expect(answers['field-jkn']).toBe(false)

    const next = answersToKrState(
      { 'field-nik': '3201234567899999', 'field-jkn': true },
      state,
      bindings,
    )
    expect(next.info.nik).toBe('3201234567899999')
    expect(next.info.namaKK).toBe('Keluarga Lama')
    expect(next.sanitasi.jkn).toBe(true)
    expect(next.sanitasi.ventilasi).toBe(true)
    expect(next.hasil).toBe('Perlu kontrol')
    expect(next.fotos).toEqual(state.fotos)
  })

  it('memfilter rule tak terpetakan dan menjaga info.namaKK agar tidak ditimpa saat sudah terisi', () => {
    const state = initialKunjunganRumahState()
    state.info.namaKK = 'Nama yang sudah diisi kader'

    const hasil = terapkanAutofillKeStateKR({
      state,
      bindings,
      rules: [
        {
          id: 'rule-nik',
          triggerFieldId: 'field-pencarian',
          targetFieldId: 'field-nik',
          sumber: 'warga',
          kolom: 'nik',
          transform: 'nik',
          mode: 'isi_kosong',
          aktif: true,
          urutan: 0,
        },
        {
          id: 'rule-nama-kk-timpa',
          triggerFieldId: 'field-pencarian',
          targetFieldId: 'field-nama-kk',
          sumber: 'warga',
          kolom: 'namaKk',
          transform: 'teks',
          mode: 'timpa',
          aktif: true,
          urutan: 1,
        },
        {
          id: 'rule-target-tidak-terpetakan',
          triggerFieldId: 'field-pencarian',
          targetFieldId: 'field-asing',
          sumber: 'warga',
          kolom: 'nik',
          transform: 'teks',
          mode: 'timpa',
          aktif: true,
          urutan: 2,
        },
      ],
      konteks: {
        wargaTerpilih: { nik: '3201234567890123', namaKk: 'Dari Import' },
      },
      triggerFieldId: 'field-pencarian',
    })

    expect(hasil.changed).toBe(true)
    expect(hasil.appliedTargets).toEqual(['field-nik'])
    expect(hasil.state.info.nik).toBe('3201234567890123')
    expect(hasil.state.info.namaKK).toBe('Nama yang sudah diisi kader')
  })

  it('mengevaluasi visibilitas UUID dan membersihkan nilai field tersembunyi', () => {
    const state = initialKunjunganRumahState()
    state.info.nik = '3201234567890123'
    state.sanitasi.jkn = true
    const rules = [
      {
        id: 'rule-vis-jkn',
        targetType: 'field' as const,
        targetId: 'field-jkn',
        triggerFieldId: 'field-nik',
        operator: 'eq' as const,
        nilaiAcuan: 'Ya',
        aktif: true,
        urutan: 0,
      },
    ]

    const visibilitas = evaluasiVisibilitasKR({ state, bindings, rules })
    const hasil = bersihkanFieldTersembunyiKR({
      state,
      bindings,
      visibilitas,
    })

    expect(visibilitas.fieldAktif.has('field-jkn')).toBe(false)
    expect(hasil.changed).toBe(true)
    expect(hasil.state.sanitasi.jkn).toBe(false)
    expect(hasil.state.info.nik).toBe(state.info.nik)
  })
})

describe('templateTerlihatKR', () => {
  it('menggabungkan status field dan section tanpa mengaktifkan field nonaktif atau memutasi template asal', () => {
    const templates = createDefaultKunjunganRumahTemplates()
    templates.keluargaInfo = templates.keluargaInfo.slice(0, 4).map((f, i) => ({
      ...f,
      runtimeId: `f${i}`,
      runtimeSectionId: `s${i}`,
      active: i !== 2,
    }))
    const before = structuredClone(templates)
    const bindings = buatKrFieldBindings(templates)
    const visible = templateTerlihatKR(
      templates,
      {
        fieldAktif: new Set(['f0', 'f1', 'f2']),
        sectionAktif: new Set(['s0', 's2', 's3']),
        toClearField: new Set(),
        toClearSection: new Set(),
      },
      bindings,
    )
    expect(visible.keluargaInfo.map((f) => f.active)).toEqual([
      true,
      false,
      false,
      false,
    ])
    expect(templates).toEqual(before)
  })
})
