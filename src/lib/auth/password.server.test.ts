import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from './password.server'

describe('password.server', () => {
  it('menghasilkan hash unik per panggilan dan memverifikasi kata sandi yang cocok', async () => {
    const h1 = await hashPassword('rahasia123')
    const h2 = await hashPassword('rahasia123')

    expect(h1).not.toBe(h2)
    expect(h1.startsWith('scrypt$')).toBe(true)
    expect(await verifyPassword('rahasia123', h1)).toBe(true)
    expect(await verifyPassword('rahasia123', h2)).toBe(true)
    expect(await verifyPassword('salah123', h1)).toBe(false)
  })

  it('menolak secara aman untuk hash kosong, null, atau format rusak', async () => {
    expect(await verifyPassword('rahasia123', null)).toBe(false)
    expect(await verifyPassword('rahasia123', undefined)).toBe(false)
    expect(await verifyPassword('rahasia123', '')).toBe(false)
    expect(await verifyPassword('rahasia123', 'bukan-format-hash')).toBe(false)
    expect(await verifyPassword('', await hashPassword('rahasia123'))).toBe(
      false,
    )
  })
})
