import { redirect } from '@tanstack/react-router'
import { getSessionToken } from '@/lib/api/server-fns'

export interface AuthUser {
  username: string
  name: string
  role: string
}

export interface AuthContext {
  user: AuthUser
}

async function ambilProfil(): Promise<AuthUser> {
  try {
    const session = await getSessionToken()
    return session.profile
  } catch {
    throw redirect({ to: '/pin' })
  }
}

export async function requireAuth(): Promise<AuthContext> {
  return { user: await ambilProfil() }
}
