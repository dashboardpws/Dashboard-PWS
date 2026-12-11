import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TARGET_KUNJUNGAN_TAHUNAN,
  TARGET_KUNJUNGAN_KECAMATAN,
  evaluasiPeringatanTargetKader,
  hitungMetrikKunjunganKader,
  targetKunjunganKecamatan,
} from './target-kunjungan'

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 10, 0, 0)

describe('targetKunjunganKecamatan', () => {
  it('mengembalikan target placeholder secara case-insensitive dan fallback bila tidak terdaftar', () => {
    expect(targetKunjunganKecamatan('PANGGUNGREJO')).toBe(
      TARGET_KUNJUNGAN_KECAMATAN.panggungrejo,
    )
    expect(targetKunjunganKecamatan('  Bugul Kidul ')).toBe(
      TARGET_KUNJUNGAN_KECAMATAN['bugul kidul'],
    )
    expect(targetKunjunganKecamatan('Kecamatan Baru')).toBe(
      DEFAULT_TARGET_KUNJUNGAN_TAHUNAN,
    )
  })
})

describe('hitungMetrikKunjunganKader', () => {
  it('menghitung jumlah selesai, tersisa, persentase, dan sisa hari secara inklusif', () => {
    const m = hitungMetrikKunjunganKader({
      userId: 'u-1',
      nama: 'Siti Aminah',
      kecamatan: 'PANGGUNGREJO',
      kelurahan: 'Trajeng',
      fasKes: 'Melati 1',
      selesai: 30,
      target: 120,
      now: at(2026, 12, 11),
    })

    expect(m.tahun).toBe(2026)
    expect(m.deadline).toBe('2026-12-31')
    expect(m.sisaHari).toBe(21)
    expect(m.selesai).toBe(30)
    expect(m.tersisa).toBe(90)
    expect(m.persenSelesai).toBe(25)
    expect(m.persenTersisa).toBe(75)
  })

  it('menjaga tersisa tetap 0 dan persen maksimal 100 saat kunjungan melewati target', () => {
    const m = hitungMetrikKunjunganKader({
      userId: 'u-1',
      nama: 'Siti Aminah',
      kecamatan: 'PANGGUNGREJO',
      kelurahan: 'Trajeng',
      fasKes: 'Melati 1',
      selesai: 150,
      target: 100,
      now: at(2026, 12, 31),
    })

    expect(m.sisaHari).toBe(1)
    expect(m.tersisa).toBe(0)
    expect(m.persenSelesai).toBe(100)
    expect(m.persenTersisa).toBe(0)
  })
})

describe('evaluasiPeringatanTargetKader', () => {
  const mk = (selesai: number, now: Date) =>
    hitungMetrikKunjunganKader({
      userId: 'u-1',
      nama: 'Siti Aminah',
      kecamatan: 'PANGGUNGREJO',
      kelurahan: 'Trajeng',
      fasKes: 'Melati 1',
      selesai,
      target: 100,
      now,
    })

  it('tidak memicu notifikasi bila batas waktu masih jauh atau sisa rumah sudah sedikit', () => {
    // Masih jauh dari batas waktu (> 60 hari)
    expect(evaluasiPeringatanTargetKader(mk(10, at(2026, 6, 15)))).toEqual({
      perluNotifikasi: false,
    })
    // Dekat batas waktu tapi tinggal 20% (< 25%)
    expect(evaluasiPeringatanTargetKader(mk(80, at(2026, 12, 20)))).toEqual({
      perluNotifikasi: false,
    })
    // Target sudah tercapai
    expect(evaluasiPeringatanTargetKader(mk(100, at(2026, 12, 25)))).toEqual({
      perluNotifikasi: false,
    })
  })

  it('meningkatkan severity sesuai kedekatan batas waktu dan besarnya sisa target', () => {
    // <= 60 hari, sisa 40% -> reminder
    const r = evaluasiPeringatanTargetKader(mk(60, at(2026, 11, 15)))
    expect(r.perluNotifikasi).toBe(true)
    if (r.perluNotifikasi) expect(r.severity).toBe('reminder')

    // <= 30 hari, sisa 35% (< 50%) -> attention
    const a = evaluasiPeringatanTargetKader(mk(65, at(2026, 12, 10)))
    expect(a.perluNotifikasi).toBe(true)
    if (a.perluNotifikasi) expect(a.severity).toBe('attention')

    // <= 30 hari, sisa 60% (>= 50%) -> critical
    const cHigh = evaluasiPeringatanTargetKader(mk(40, at(2026, 12, 10)))
    expect(cHigh.perluNotifikasi).toBe(true)
    if (cHigh.perluNotifikasi) {
      expect(cHigh.severity).toBe('critical')
      expect(cHigh.title).toContain('60 rumah tersisa')
    }

    // <= 14 hari, sisa 30% -> critical
    const cNear = evaluasiPeringatanTargetKader(mk(70, at(2026, 12, 22)))
    expect(cNear.perluNotifikasi).toBe(true)
    if (cNear.perluNotifikasi) expect(cNear.severity).toBe('critical')
  })
})
