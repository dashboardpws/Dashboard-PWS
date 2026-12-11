import { redirect } from '@tanstack/react-router'
import { getSessionToken } from '@/lib/api/server-fns'

/**
 * Kontrak kredensial login.
 *
 * Dibungkus sebagai tipe tersendiri agar jika jenis kredensial berubah di masa
 * depan (mis. email+password berganti nomor HP/username/OTP), titik perubahan
 * terpusat di kontrak ini, halaman login, dan `verifikasiKredensial`.
 */
export interface LoginCredentials {
  email: string
  password: string
}

/**
 * Profil kader yang sedang login, berasal dari baris `users` yang ditautkan ke
 * `fasilitas_kesehatan` dan `wilayah_kerja`.
 */
export interface AuthUser {
  id: string
  email: string
  name: string
  fasKesId: number
  fasKes: string
  kelurahan: string
  kecamatan: string
}

/** Bentuk return `beforeLoad`. `user` diteruskan ke router context supaya
 *  `AuthProvider` membacanya dari sana tanpa hop tambahan ke `valid_session`. */
export interface AuthContext {
  user: AuthUser
}

// Baca sesi dari cookie httpOnly via server fn; tanpa sesi valid → redirect /login.
async function ambilProfil(): Promise<AuthUser> {
  try {
    const session = await getSessionToken()
    return session.profile
  } catch {
    throw redirect({ to: '/login' })
  }
}

export async function requireAuth(): Promise<AuthContext> {
  return { user: await ambilProfil() }
}
