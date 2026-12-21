import { hasilKind } from '@/lib/kunjungan-rumah/hasil'
import { deriveTindakLanjut, kunjunganLebihBaru } from '@/lib/dashboard/warning'
import type {
  JadwalItem,
  KunjunganRecordLike,
  TindakLanjutItem,
} from '@/lib/dashboard/warning'

export interface VisitLike {
  id: string
  nik: string | null
  nama: string
  kelurahan: string
  tanggal: string
  hasil: string
  jadwal: string
  waktuSimpan?: string
}

const TEKS = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

function isoTanggal(v: unknown): string {
  const s = TEKS(v).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''
}

export function keVisitRecord(records: unknown[]): VisitLike[] {
  const out: VisitLike[] = []
  for (const raw of records) {
    if (!raw || typeof raw !== 'object') continue
    const rec = raw as Record<string, unknown>
    const info = (
      rec.info && typeof rec.info === 'object' ? rec.info : {}
    ) as Record<string, unknown>
    const id = TEKS(rec.id)
    if (!id) continue
    out.push({
      id,
      nik: TEKS(info.nik) || null,
      nama: TEKS(info.namaKK) || TEKS(info.nama_art) || '-',
      kelurahan: TEKS(info.kelurahan) || '-',
      tanggal: isoTanggal(info.tglPengumpulan) || isoTanggal(rec.waktuSimpan),
      hasil: TEKS(rec.hasil),
      jadwal: isoTanggal(rec.jadwal),
      waktuSimpan: TEKS(rec.waktuSimpan) || undefined,
    })
  }
  return out
}

export function keKunjunganRecordLike(
  visits: VisitLike[],
): KunjunganRecordLike[] {
  return visits.map((v) => ({
    id: v.id,
    nik: v.nik,
    nama: v.nama,
    kelurahan: v.kelurahan,
    tanggal: v.tanggal,
    hasil: v.hasil || null,
    waktuSimpan: v.waktuSimpan,
  }))
}

function kunjunganTerbaru(visits: VisitLike[]): VisitLike[] {
  const latest = new Map<string, VisitLike>()
  for (const v of visits) {
    if (!v.nik) continue
    const cur = latest.get(v.nik)
    if (!cur || kunjunganLebihBaru(v, cur)) latest.set(v.nik, v)
  }
  return [...latest.values()]
}

// Tanggal lewat sengaja tetap berstatus 'terjadwal' agar memicu jadwal_terlambat di warning.ts.
export function deriveJadwal(visits: VisitLike[]): JadwalItem[] {
  const out: JadwalItem[] = []
  for (const v of kunjunganTerbaru(visits)) {
    if (!v.jadwal) continue
    if (hasilKind(v.hasil) !== 'jadwal') continue
    out.push({
      id: v.id,
      nik: v.nik,
      nama: v.nama,
      kelurahan: v.kelurahan,
      tanggal: v.jadwal,
      status: 'terjadwal',
    })
  }
  return out
}

export function deriveTindakLanjutDari(
  visits: VisitLike[],
): TindakLanjutItem[] {
  return deriveTindakLanjut(keKunjunganRecordLike(visits))
}

export function sumberWarningDari(records: unknown[]): {
  jadwal: JadwalItem[]
  tindakLanjut: TindakLanjutItem[]
} {
  const visits = keVisitRecord(records)
  return {
    jadwal: deriveJadwal(visits),
    tindakLanjut: deriveTindakLanjutDari(visits),
  }
}
