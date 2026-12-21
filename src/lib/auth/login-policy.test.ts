import { describe, expect, it } from 'vitest'
import {
  BATAS_GAGAL,
  COOLDOWN_AWAL_MS,
  COOLDOWN_MAKS_MS,
  PANJANG_MAKS_PASSWORD,
  PANJANG_MIN_PASSWORD,
  hitungCooldown,
  isValidEmail,
  normalkanEmail,
  sisaMenit,
  validasiPasswordBaru,
} from './login-policy'

describe('normalkanEmail', () => {
  it('merapikan spasi pinggir dan mengubah ke huruf kecil', () => {
    expect(normalkanEmail('  Admin@Puskesmas.ID  ')).toBe('admin@puskesmas.id')
    expect(normalkanEmail('kader@example.com')).toBe('kader@example.com')
    expect(normalkanEmail('   ')).toBe('')
  })
})

describe('isValidEmail', () => {
  it('menerima format email wajar dan menolak input kosong atau rusak', () => {
    expect(isValidEmail('siti@puskesmas.id')).toBe(true)
    expect(isValidEmail('  Bidan.Trajeng+1@kota.go.id ')).toBe(true)
    expect(isValidEmail('')).toBe(false)
    expect(isValidEmail('tanpa-at.com')).toBe(false)
    expect(isValidEmail('siti@localhost')).toBe(false)
    expect(isValidEmail('ada spasi@puskesmas.id')).toBe(false)
    expect(isValidEmail(`${'a'.repeat(251)}@b.co`)).toBe(false)
  })
})

describe('validasiPasswordBaru', () => {
  it('menolak kata sandi terlalu pendek atau terlalu panjang', () => {
    expect(validasiPasswordBaru('')).not.toBeNull()
    expect(validasiPasswordBaru('1234567')).not.toBeNull()
    expect(validasiPasswordBaru('a'.repeat(PANJANG_MIN_PASSWORD))).toBeNull()
    expect(validasiPasswordBaru('a'.repeat(PANJANG_MAKS_PASSWORD))).toBeNull()
    expect(
      validasiPasswordBaru('a'.repeat(PANJANG_MAKS_PASSWORD + 1)),
    ).not.toBeNull()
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
