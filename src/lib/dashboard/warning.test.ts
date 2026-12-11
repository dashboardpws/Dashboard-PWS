import { describe, expect, it } from 'vitest'
import {
  buildWarnings,
  computePeriod,
  deriveTindakLanjut,
  filterJadwalTerlambat,
  warningTarget,
} from './warning'
import type { CoverageRegion, JadwalItem } from './warning'
import { hitungMetrikKunjunganKader } from '@/lib/kunjungan-rumah/target-kunjungan'

// Pakai Date lokal supaya batas hari tidak bergantung timezone mesin CI.
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 10, 0, 0)

const regions = (rows: [string, number, number][]): CoverageRegion[] =>
  rows.map(([name, total, dikunjungi]) => ({ name, total, dikunjungi }))

const jadwal = (
  id: string,
  tanggal: string,
  status: JadwalItem['status'] = 'terjadwal',
  kelurahan = 'A',
): JadwalItem => ({ id, nik: null, nama: id, kelurahan, tanggal, status })

describe('computePeriod', () => {
  it('menghitung status dan sisa hari dengan akhir periode inklusif', () => {
    expect(
      computePeriod('2026-01-01', '2026-12-31', at(2025, 12, 31)).status,
    ).toBe('upcoming')

    const mid = computePeriod('2026-01-01', '2026-12-31', at(2026, 6, 15))
    expect(mid.status).toBe('active')
    expect(mid.daysRemaining).toBeGreaterThan(0)
    expect(mid.progress).toBeGreaterThan(0)
    expect(mid.progress).toBeLessThan(1)

    const lastDay = computePeriod('2026-01-01', '2026-12-31', at(2026, 12, 31))
    expect(lastDay.status).toBe('active')
    expect(lastDay.daysRemaining).toBe(1)

    const ended = computePeriod('2026-01-01', '2026-12-31', at(2027, 1, 1))
    expect(ended.status).toBe('ended')
    expect(ended.daysRemaining).toBe(0)
    expect(ended.progress).toBe(1)
  })
})

describe('buildWarnings', () => {
  it('kosong bila semua sasaran sudah dikunjungi', () => {
    expect(
      buildWarnings(
        { regions: regions([['A', 100, 100]]) },
        { now: at(2026, 12, 25) },
      ),
    ).toHaveLength(0)
  })

  it('mengakumulasi sasaran belum dikunjungi dan memilih milestone periode terkecil', () => {
    const [sasaran] = buildWarnings(
      {
        regions: regions([
          ['A', 1000, 900],
          ['B', 250, 180],
        ]),
      },
      { now: at(2026, 3, 1) },
    )
    expect(sasaran).toMatchObject({
      type: 'sasaran_belum_dikunjungi',
      severity: 'critical',
    })
    expect(sasaran!.title).toContain('170')

    const findMilestone = (now: Date) =>
      buildWarnings({ regions: regions([['A', 100, 90]]) }, { now }).find(
        (w) => w.type === 'periode_mendekati_akhir',
      )

    expect(findMilestone(at(2026, 9, 1))).toBeUndefined()
    expect(findMilestone(at(2026, 10, 20))?.severity).toBe('info')
    expect(findMilestone(at(2026, 12, 3))?.severity).toBe('reminder')
    expect(findMilestone(at(2026, 12, 20))?.severity).toBe('attention')
    expect(findMilestone(at(2026, 12, 28))?.severity).toBe('critical')
  })

  it('cakupan rendah mengabaikan wilayah kecil dan membedakan attention vs critical', () => {
    const low = buildWarnings(
      {
        regions: regions([
          ['Aman', 100, 92],
          ['Sedang', 100, 64],
          ['Kritis', 100, 30],
          ['Kecil', 5, 1],
        ]),
      },
      { now: at(2026, 6, 15) },
    ).filter((w) => w.type === 'cakupan_wilayah_rendah')

    expect(low.map((w) => [w.region, w.severity])).toEqual([
      ['Kritis', 'critical'],
      ['Sedang', 'attention'],
    ])
  })

  it('tindak lanjut memakai severity umur terburuk dan mengabaikan selesai', () => {
    const w = buildWarnings(
      {
        regions: regions([['A', 10, 10]]),
        tindakLanjut: [
          {
            id: '1',
            nik: '1',
            nama: '1',
            kelurahan: 'A',
            tanggal: '2026-05-10',
            status: 'belum',
          },
          {
            id: '2',
            nik: '2',
            nama: '2',
            kelurahan: 'A',
            tanggal: '2026-06-10',
            status: 'proses',
          },
          {
            id: '3',
            nik: '3',
            nama: '3',
            kelurahan: 'A',
            tanggal: '2026-04-01',
            status: 'selesai',
          },
        ],
      },
      { now: at(2026, 6, 15) },
    ).find((x) => x.type === 'tindak_lanjut_belum_selesai')

    expect(w?.severity).toBe('critical')
    expect(w?.title).toContain('2')
  })

  it('menghormati filter wilayah dan rentang periode', () => {
    const byRegion = buildWarnings(
      {
        regions: regions([
          ['A', 100, 50],
          ['B', 100, 90],
        ]),
      },
      { now: at(2026, 6, 15), region: 'B' },
    )
    expect(byRegion).toHaveLength(1)
    expect(byRegion[0]).toMatchObject({
      type: 'sasaran_belum_dikunjungi',
      region: 'B',
    })

    const byPeriod = buildWarnings(
      {
        regions: regions([['A', 10, 10]]),
        jadwal: [jadwal('x', '2026-02-01')],
      },
      {
        now: at(2026, 6, 15),
        period: { startDate: '2026-04-01', endDate: '2026-06-30' },
      },
    )
    expect(byPeriod.some((w) => w.type === 'jadwal_terlambat')).toBe(false)
  })

  it('memunculkan peringatan target kunjungan kader saat mendekati batas waktu dengan banyak rumah tersisa', () => {
    const targetKader = hitungMetrikKunjunganKader({
      userId: 'kader-1',
      nama: 'Siti Aminah',
      kecamatan: 'PANGGUNGREJO',
      kelurahan: 'Trajeng',
      fasKes: 'Melati 1',
      selesai: 20,
      target: 120,
      now: at(2026, 12, 11),
    })

    const list = buildWarnings(
      { regions: regions([['Trajeng', 100, 100]]), targetKader },
      { now: at(2026, 12, 11), region: 'Trajeng' },
    )
    const w = list.find((item) => item.type === 'target_kunjungan_kader')
    expect(w).toBeDefined()
    expect(w?.severity).toBe('critical')
    expect(w?.region).toBeNull()
    expect(warningTarget(w!).to).toBe('/kunjungan-rumah')
  })
})

describe('filterJadwalTerlambat', () => {
  it('hanya meloloskan jadwal terjadwal sebelum hari ini dalam periode dan wilayah', () => {
    const list = [
      jadwal('lewat-a', '2026-06-14', 'terjadwal', 'A'),
      jadwal('hari-ini', '2026-06-15', 'terjadwal', 'A'),
      jadwal('selesai', '2026-06-01', 'selesai', 'A'),
      jadwal('batal', '2026-06-01', 'batal', 'A'),
      jadwal('luar-periode', '2026-02-01', 'terjadwal', 'A'),
      jadwal('lewat-b', '2026-05-01', 'terjadwal', 'B'),
    ]

    const period = { startDate: '2026-04-01', endDate: '2026-06-30' }
    expect(
      filterJadwalTerlambat(list, { now: at(2026, 6, 15), period }).map(
        (x) => x.id,
      ),
    ).toEqual(['lewat-a', 'lewat-b'])
    expect(
      filterJadwalTerlambat(list, {
        now: at(2026, 6, 15),
        period,
        region: 'B',
      }).map((x) => x.id),
    ).toEqual(['lewat-b'])
    expect(
      filterJadwalTerlambat([jadwal('1', '2025-12-31')], {
        now: at(2025, 12, 1),
        period: { startDate: '2026-01-01', endDate: '2026-12-31' },
      }),
    ).toEqual([])
  })
})

describe('deriveTindakLanjut', () => {
  const rec = (
    id: string,
    nik: string,
    tanggal: string,
    hasil: string | null,
    waktuSimpan?: string,
  ) => ({ id, nik, nama: id, kelurahan: 'A', tanggal, hasil, waktuSimpan })

  it('menentukan status terbuka dari kunjungan terbaru dan tie-break waktuSimpan di hari sama', () => {
    const items = deriveTindakLanjut([
      rec('a1', '111', '2026-05-01', 'Kontrol ulang'),
      rec('a2', '111', '2026-06-01', 'Selesai — sehat / terkendali'),
      rec('b1', '222', '2026-05-01', 'Rujuk ke Puskesmas'),
      rec('c1', '333', '2026-05-01', 'Selesai — sehat / terkendali'),
    ])
    expect(items.map((i) => i.nik)).toEqual(['222'])

    const lama = rec(
      'k',
      '111',
      '2026-05-01',
      'Kontrol ulang',
      '2026-05-01T08:00:00.000Z',
    )
    const baru = rec(
      's',
      '111',
      '2026-05-01',
      'Selesai — sehat / terkendali',
      '2026-05-01T09:00:00.000Z',
    )
    expect(deriveTindakLanjut([lama, baru])).toEqual([])
    expect(deriveTindakLanjut([baru, lama])).toEqual([])
  })
})
