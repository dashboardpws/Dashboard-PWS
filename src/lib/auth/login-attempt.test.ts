import { describe, expect, it } from 'vitest'
import {
  BATAS_GAGAL,
  COOLDOWN_AWAL_MS,
  COOLDOWN_MAKS_MS,
  emailValid,
  hitungCooldown,
  normalkanEmail,
  sisaMenit,
} from './login-attempt'

describe('normalkanEmail & emailValid', () => {
  it('merapikan spasi dan huruf besar email', () => {
    expect(normalkanEmail('  Siti.Aminah@PWS.Local  ')).toBe(
      'siti.aminah@pws.local',
    )
    expect(emailValid('  Siti@example.com ')).toBe(true)
    expect(emailValid('tanpa-at.com')).toBe(false)
    expect(emailValid('tanpa@domain')).toBe(false)
    expect(emailValid('')).toBe(false)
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
