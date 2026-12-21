import { describe, expect, it } from 'vitest'
import {
  cariTemplate,
  idDragTemplate,
  presetDariTemplate,
  templatePerKelompok,
  TEMPLATE_FIELD,
} from './template-field'
import { cariSumber, SUMBER_CARI_WARGA } from './sumber-opsi'
import { validasiFieldPenuh } from './validasi'
import { IKON_KOMPONEN } from '@/components/kelola/builder/ikon-builder'

describe('katalog TEMPLATE_FIELD', () => {
  it('setiap kelompok lolos validasiFieldPenuh tanpa error nama, duplikat, atau sumber opsi', () => {
    for (const kelompok of templatePerKelompok()) {
      const hasil = validasiFieldPenuh({
        fields: kelompok.daftar.map((t) => presetDariTemplate(t)),
      })
      expect(hasil, kelompok.kelompok).toEqual({ ok: true })
    }
  })

  it('pasangan sumber opsi konsisten dan cari_warga menunjuk kolom yang sama', () => {
    for (const t of TEMPLATE_FIELD) {
      expect(t.optionSourceType === null, t.id).toBe(t.optionSourceKey === null)
      if (t.optionSourceType === SUMBER_CARI_WARGA) {
        expect(
          cariSumber(t.optionSourceType, t.optionSourceKey)?.kolom,
          t.id,
        ).toBe(t.optionSourceKey)
      }
    }
  })

  it('id unik, cocok round-trip idDragTemplate, dan menolak prefix non-template', () => {
    const ids = TEMPLATE_FIELD.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const t of TEMPLATE_FIELD) {
      expect(cariTemplate(idDragTemplate(t.id))?.id).toBe(t.id)
    }
    expect(cariTemplate('template-tidak-ada')).toBeNull()
    expect(cariTemplate('palette-select')).toBeNull()
  })

  it('semua ikon template terdaftar di IKON_KOMPONEN dan RT/RW bertipe number', () => {
    for (const t of TEMPLATE_FIELD) {
      expect(IKON_KOMPONEN[t.ikon], `${t.id} (${t.ikon})`).toBeDefined()
    }
    expect(cariTemplate(idDragTemplate('warga-rt'))?.tipe).toBe('number')
    expect(cariTemplate(idDragTemplate('warga-rw'))?.tipe).toBe('number')
  })
})
