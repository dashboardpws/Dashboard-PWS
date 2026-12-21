import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SignJWT } from 'jose'
import {
  ekstrakIpPemohon,
  revokeUserSessions,
  touchSession,
} from './session.server'

const dbMock = vi.hoisted(() => ({
  execute: vi.fn(),
  delete: vi.fn(),
  select: vi.fn(),
  insert: vi.fn(),
}))

const cookieMock = vi.hoisted(() => ({
  setCookie: vi.fn(),
  getRequestHeaders: vi.fn(),
  getRequestIP: vi.fn(),
}))

vi.mock('@/lib/server/db.server', () => ({ db: dbMock }))
vi.mock('@tanstack/react-start/server', () => cookieMock)

const TEST_SECRET_B64 = Buffer.from(
  '0123456789abcdef0123456789abcdef',
).toString('base64')

async function buatJwtUji(userId: string): Promise<string> {
  return await new SignJWT({ clientUUID: Math.random().toString(36) })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setExpirationTime('1h')
    .sign(Buffer.from(TEST_SECRET_B64, 'base64'))
}

describe('ekstrakIpPemohon', () => {
  it('membaca Web Headers secara benar dengan prioritas header proxy tepercaya', () => {
    const hVercel = new Headers({
      'x-vercel-forwarded-for': '203.0.113.10, 10.0.0.1',
      'x-real-ip': '198.51.100.2',
      'x-forwarded-for': '192.0.2.9',
    })
    expect(ekstrakIpPemohon(hVercel)).toBe('203.0.113.10')

    const hReal = new Headers({
      'x-real-ip': '198.51.100.2',
      'x-forwarded-for': '192.0.2.9',
    })
    expect(ekstrakIpPemohon(hReal)).toBe('198.51.100.2')

    const hXff = new Headers({ 'x-forwarded-for': ' 192.0.2.9 , 10.0.0.2 ' })
    expect(ekstrakIpPemohon(hXff)).toBe('192.0.2.9')

    expect(ekstrakIpPemohon(new Headers(), '127.0.0.1')).toBe('127.0.0.1')
    expect(ekstrakIpPemohon(new Headers())).toBe('lokal')
  })

  it('memotong IP terlalu panjang menjadi maksimal 64 karakter', () => {
    const h = new Headers({ 'x-real-ip': 'a'.repeat(100) })
    expect(ekstrakIpPemohon(h)).toHaveLength(64)
  })
})

describe('touchSession & revokeUserSessions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.SECRET_KEY = TEST_SECRET_B64
    dbMock.delete.mockReturnValue({ where: vi.fn().mockResolvedValue([]) })
  })

  it('memakai cache dalam TTL singkat dan melewati cache saat bypassCache=true', async () => {
    const userId = '00000000-0000-0000-0000-000000000010'
    const token = await buatJwtUji(userId)
    const expSec = Math.floor((Date.now() + 30 * 60_000) / 1000)

    dbMock.execute.mockResolvedValueOnce([
      {
        exp: expSec,
        id: userId,
        email: 'admin@puskesmas.id',
        nama: 'Admin Satu',
        is_admin: true,
      },
    ])

    const pertama = await touchSession(token)
    expect(pertama.profile).toEqual({
      id: userId,
      email: 'admin@puskesmas.id',
      name: 'Admin Satu',
      isAdmin: true,
    })
    expect(dbMock.execute).toHaveBeenCalledTimes(1)

    const kedua = await touchSession(token)
    expect(kedua.profile.isAdmin).toBe(true)
    expect(dbMock.execute).toHaveBeenCalledTimes(1)

    dbMock.execute.mockResolvedValueOnce([
      {
        exp: expSec,
        id: userId,
        email: 'admin@puskesmas.id',
        nama: 'Admin Satu',
        is_admin: false,
      },
    ])
    const segar = await touchSession(token, { bypassCache: true })
    expect(segar.profile.isAdmin).toBe(false)
    expect(dbMock.execute).toHaveBeenCalledTimes(2)
  })

  it('menghapus cache lokal ketika revokeUserSessions dipanggil', async () => {
    const userId = '00000000-0000-0000-0000-000000000011'
    const token = await buatJwtUji(userId)
    const expSec = Math.floor((Date.now() + 30 * 60_000) / 1000)

    dbMock.execute.mockResolvedValueOnce([
      {
        exp: expSec,
        id: userId,
        email: 'kader@puskesmas.id',
        nama: 'Kader Satu',
        is_admin: false,
      },
    ])
    await touchSession(token)

    await revokeUserSessions(userId)
    expect(dbMock.delete).toHaveBeenCalledTimes(1)

    dbMock.execute.mockResolvedValueOnce([])
    await expect(touchSession(token)).rejects.toThrow('Unauthorized')
  })
})
