import { describe, expect, it } from 'vitest'
import {
  BATAS_GAGAL,
  COOLDOWN_AWAL_MS,
  COOLDOWN_MAKS_MS,
  hitungCooldown,
  normalkanPin,
  pinBenar,
  sisaMenit,
} from './pin-attempt'

describe('normalkanPin', () => {
  it('membuang nol di depan sambil menyisakan minimal satu digit', () => {
    expect(normalkanPin('012345')).toBe('12345')
    expect(normalkanPin('0000')).toBe('0')
    expect(normalkanPin('0')).toBe('0')
    expect(normalkanPin('101010')).toBe('101010')
  })

  it('membuang karakter non-digit dan mengembalikan kosong bila tanpa digit', () => {
    expect(normalkanPin('  123456  ')).toBe('123456')
    expect(normalkanPin('')).toBe('')
    expect(normalkanPin('   ')).toBe('')
    expect(normalkanPin('abc')).toBe('')
  })
})

describe('pinBenar', () => {
  it('mencocokkan PIN termasuk variasi nol di depan dan menolak PIN berbeda', () => {
    expect(pinBenar('123456', '123456')).toBe(true)
    expect(pinBenar('123456', '0123456')).toBe(true)
    expect(pinBenar('0123456', '123456')).toBe(true)
    expect(pinBenar('123456', '654321')).toBe(false)
  })

  it('menolak panjang berbeda tanpa melempar', () => {
    // timingSafeEqual di server melempar jika panjang buffer berbeda.
    expect(() => pinBenar('123', '123456')).not.toThrow()
    expect(pinBenar('123', '123456')).toBe(false)
  })

  it('menolak PIN kosong secara fail-closed termasuk saat PIN env kosong', () => {
    expect(pinBenar('', '123456')).toBe(false)
    expect(pinBenar('123456', '')).toBe(false)
    expect(pinBenar('', '')).toBe(false)
    expect(pinBenar('abc', '')).toBe(false)
  })

  it('memanggil comparator server dengan input ternormalisasi dan tidak memanggil saat kosong/beda panjang', () => {
    const diterima: string[][] = []
    const bandingkan = (a: string, b: string) => {
      diterima.push([a, b])
      return a === b
    }

    expect(pinBenar('0123456', '123456', bandingkan)).toBe(true)
    expect(pinBenar('', '', bandingkan)).toBe(false)
    expect(pinBenar('123', '123456', bandingkan)).toBe(false)
    expect(diterima).toEqual([['123456', '123456']])
  })
})

describe('sisaMenit', () => {
  it('membulatkan ke atas dengan batas bawah 1 menit', () => {
    expect(sisaMenit(60_000)).toBe(1)
    expect(sisaMenit(61_000)).toBe(2)
    expect(sisaMenit(15 * 60_000)).toBe(15)
    expect(sisaMenit(30_000)).toBe(1)
    expect(sisaMenit(0)).toBe(1)
    expect(sisaMenit(-5_000)).toBe(1)
  })
})

describe('hitungCooldown', () => {
  it('menggandakan jeda mulai dari BATAS_GAGAL sampai plafon maksimum', () => {
    expect(hitungCooldown(BATAS_GAGAL)).toBe(COOLDOWN_AWAL_MS)
    expect(hitungCooldown(BATAS_GAGAL + 1)).toBe(COOLDOWN_AWAL_MS * 2)
    expect(hitungCooldown(BATAS_GAGAL + 2)).toBe(COOLDOWN_AWAL_MS * 4)
    expect(hitungCooldown(BATAS_GAGAL + 50)).toBe(COOLDOWN_MAKS_MS)
    expect(hitungCooldown(1000)).toBe(COOLDOWN_MAKS_MS)
  })

  it('tetap mengembalikan cooldown awal yang valid untuk hitungan di bawah ambang atau negatif', () => {
    expect(hitungCooldown(0)).toBe(COOLDOWN_AWAL_MS)
    expect(hitungCooldown(-5)).toBe(COOLDOWN_AWAL_MS)
  })
})
