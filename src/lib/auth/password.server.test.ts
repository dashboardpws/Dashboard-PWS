import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from './password.server'

describe('hashPassword & verifyPassword', () => {
  it('membuat hash unik dengan salt acak dan memverifikasi kata sandi yang benar', async () => {
    const hash1 = await hashPassword('rahasia123')
    const hash2 = await hashPassword('rahasia123')

    expect(hash1).toMatch(/^scrypt\$32768\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/)
    expect(hash1).not.toBe(hash2)
    expect(await verifyPassword('rahasia123', hash1)).toBe(true)
    expect(await verifyPassword('rahasia123', hash2)).toBe(true)
    expect(await verifyPassword('salah1234', hash1)).toBe(false)
  })

  it('menolak hash kosong, rusak, atau parameter scrypt tidak valid tanpa melempar', async () => {
    expect(await verifyPassword('rahasia123', null)).toBe(false)
    expect(await verifyPassword('rahasia123', undefined)).toBe(false)
    expect(await verifyPassword('rahasia123', '')).toBe(false)
    expect(await verifyPassword('rahasia123', 'bukan-format-scrypt')).toBe(
      false,
    )
    expect(
      await verifyPassword(
        'rahasia123',
        `scrypt$3$8$1$${'a'.repeat(32)}$${'b'.repeat(128)}`,
      ),
    ).toBe(false)
    expect(
      await verifyPassword(
        'rahasia123',
        `scrypt$1048576$8$1$${'a'.repeat(32)}$${'b'.repeat(128)}`,
      ),
    ).toBe(false)
    expect(await verifyPassword('rahasia123', 'scrypt$0$8$1$aa$bb')).toBe(false)
  })
})
