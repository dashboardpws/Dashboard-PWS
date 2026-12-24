import { isRedirect, redirect } from '@tanstack/react-router'
import { getSessionToken } from '@/lib/api/server-fns'

export interface AuthUser {
  id: string
  email: string
  name: string
  isAdmin: boolean
  wilayah?: { kelurahan: string; kecamatan: string } | null
}

export interface AuthContext {
  user: AuthUser
}

async function ambilProfil(fresh = false): Promise<AuthUser> {
  try {
    const session = await getSessionToken({ data: { fresh } })
    return { ...session.profile, wilayah: session.wilayah }
  } catch {
    throw redirect({ to: '/login' })
  }
}

export async function requireAuth(): Promise<AuthContext> {
  return { user: await ambilProfil(false) }
}

export async function requireAdmin(): Promise<AuthContext> {
  try {
    // fresh: true melewati cache sesi agar promosi/pencabutan admin lewat CLI langsung berlaku.
    const user = await ambilProfil(true)
    if (!user.isAdmin) {
      throw redirect({ to: '/' })
    }
    return { user }
  } catch (err) {
    if (isRedirect(err)) throw err
    throw redirect({ to: '/login' })
  }
}
