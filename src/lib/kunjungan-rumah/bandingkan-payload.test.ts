import { describe, expect, it } from 'vitest'
import { initialKunjunganRumahState } from './store/kunjungan-rumah-reducer'
import { payloadDariRecord, payloadSama } from './bandingkan-payload'
import type { PayloadForm } from './bandingkan-payload'
import type { KunjunganRumahRecord } from './types'

function payloadDasar(): PayloadForm {
  const s = initialKunjunganRumahState()
  return {
    info: { ...s.info, namaKK: 'Keluarga A' },
    sanitasi: s.sanitasi,
    anggota: [],
    penilaian: [
      {
        id: 'p1',
        anggotaId: 'a1',
        sasaran: 'dewasa',
        values: { td: '120/80', nadi: '80' },
        checks: { sehat: true },
        prioritas: [],
      },
    ],
    masalah: [],
    hasil: s.hasil,
    jadwal: s.jadwal,
    ttd: s.ttd,
    fotos: [],
    tambahan: { catatan: 'Aman' },
  }
}

function balikKunci(nilai: unknown): unknown {
  if (Array.isArray(nilai)) return nilai.map(balikKunci)
  if (nilai && typeof nilai === 'object') {
    return Object.fromEntries(
      Object.entries(nilai)
        .reverse()
        .map(([key, value]) => [key, balikKunci(value)]),
    )
  }
  return nilai
}

describe('payloadSama', () => {
  it('mengabaikan urutan kunci objek dan objek bersarang', () => {
    const a = payloadDasar()
    const b = balikKunci(a) as PayloadForm
    expect(Object.keys(b.penilaian[0]!.values)).not.toEqual(
      Object.keys(a.penilaian[0]!.values),
    )
    expect(payloadSama(a, b)).toBe(true)
  })

  it('mendeteksi perubahan nilai dan perubahan urutan array', () => {
    const a = payloadDasar()
    const bedaNilai: PayloadForm = {
      ...a,
      penilaian: [
        {
          ...a.penilaian[0]!,
          values: { ...a.penilaian[0]!.values, td: '130/90' },
        },
      ],
    }
    expect(payloadSama(a, bedaNilai)).toBe(false)

    a.penilaian.push({ ...a.penilaian[0]!, id: 'p2' })
    const bedaUrutan: PayloadForm = {
      ...a,
      penilaian: [...a.penilaian].reverse(),
    }
    expect(payloadSama(a, bedaUrutan)).toBe(false)
  })

  it('mengabaikan properti bernilai undefined seperti JSON', () => {
    const a: PayloadForm = { ...payloadDasar(), tambahan: {} }
    const b = {
      ...a,
      tambahan: { x: undefined },
    } as unknown as PayloadForm
    expect(payloadSama(a, b)).toBe(true)
  })
})

describe('payloadDariRecord', () => {
  it('membuang metadata penyimpanan sambil mempertahankan semua field form', () => {
    const buat = (id: string, waktuSimpan: string): KunjunganRumahRecord => ({
      id,
      schemaVersion: 17,
      clientId: `${id}-client`,
      syncedAt: waktuSimpan,
      waktuSimpan,
      ...payloadDasar(),
    })

    const a = payloadDariRecord(buat('a', '2026-01-01T00:00:00.000Z'))
    const b = payloadDariRecord(buat('b', '2026-02-02T00:00:00.000Z'))
    expect(a).toEqual(payloadDasar())
    expect(payloadSama(a, b)).toBe(true)
  })
})
