import { describe, expect, it } from 'vitest'
import { bottomNavItemsForUser, navItemsForUser } from './nav'
import type { AuthUser } from '@/lib/auth/auth'

const KADER: AuthUser = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'kader@puskesmas.id',
  name: 'Siti Aminah',
  isAdmin: false,
}

const ADMIN: AuthUser = {
  id: '00000000-0000-0000-0000-000000000002',
  email: 'admin@puskesmas.id',
  name: 'Admin Puskesmas',
  isAdmin: true,
}

describe('navItemsForUser', () => {
  it('menyembunyikan menu Kelola dari akun biasa dan pengguna tanpa sesi', () => {
    expect(navItemsForUser(null).some((i) => i.to === '/kelola')).toBe(false)
    expect(navItemsForUser(KADER).some((i) => i.to === '/kelola')).toBe(false)
  })

  it('menampilkan menu Kelola hanya untuk admin', () => {
    expect(navItemsForUser(ADMIN).some((i) => i.to === '/kelola')).toBe(true)
  })

  it('nav bawah tidak menampilkan Kelola maupun Notifikasi', () => {
    for (const user of [null, KADER, ADMIN]) {
      const routes = bottomNavItemsForUser(user).map((i) => i.to)
      expect(routes).not.toContain('/kelola')
      expect(routes).not.toContain('/notifikasi')
    }
  })
})
