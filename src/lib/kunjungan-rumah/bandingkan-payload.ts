import type { KunjunganRumahRecord } from './types'

// Kecualikan metadata penyimpanan yang berubah tiap simpan agar deteksi perubahan mode edit akurat.
export type PayloadForm = Pick<
  KunjunganRumahRecord,
  | 'info'
  | 'sanitasi'
  | 'anggota'
  | 'penilaian'
  | 'masalah'
  | 'hasil'
  | 'jadwal'
  | 'ttd'
  | 'fotos'
  | 'tambahan'
>

export function payloadDariRecord(record: KunjunganRumahRecord): PayloadForm {
  return {
    info: record.info,
    sanitasi: record.sanitasi,
    anggota: record.anggota,
    penilaian: record.penilaian,
    masalah: record.masalah,
    hasil: record.hasil,
    jadwal: record.jadwal,
    ttd: record.ttd,
    fotos: record.fotos,
    tambahan: record.tambahan,
  }
}

// Urutkan kunci karena JSONB tidak menjaga urutan kunci, dan buang undefined agar setara JSON.
function normalisasi(nilai: unknown): unknown {
  if (Array.isArray(nilai)) return nilai.map(normalisasi)
  if (nilai && typeof nilai === 'object') {
    const sumber = nilai as Record<string, unknown>
    return Object.keys(sumber)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        const v = sumber[key]
        if (v !== undefined) acc[key] = normalisasi(v)
        return acc
      }, {})
  }
  return nilai
}

export function payloadSama(a: PayloadForm, b: PayloadForm): boolean {
  return JSON.stringify(normalisasi(a)) === JSON.stringify(normalisasi(b))
}
