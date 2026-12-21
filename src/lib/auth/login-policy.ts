export const BATAS_GAGAL = 5
export const BATAS_GAGAL_IP = 25
export const COOLDOWN_AWAL_MS = 15_000
export const COOLDOWN_MAKS_MS = 15 * 60_000
export const PANJANG_MIN_PASSWORD = 8
// Batasi panjang input sebelum masuk ke scrypt agar tidak memicu beban memori/CPU berlebih.
export const PANJANG_MAKS_PASSWORD = 128

export function normalkanEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isValidEmail(email: string): boolean {
  const bersih = normalkanEmail(email)
  if (bersih.length === 0 || bersih.length > 255) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bersih)
}

export function validasiPasswordBaru(password: string): string | null {
  if (password.length < PANJANG_MIN_PASSWORD) {
    return `Kata sandi minimal ${PANJANG_MIN_PASSWORD} karakter.`
  }
  if (password.length > PANJANG_MAKS_PASSWORD) {
    return `Kata sandi maksimal ${PANJANG_MAKS_PASSWORD} karakter.`
  }
  return null
}

export interface StatusLockout {
  terkunci: boolean
  sisaMs: number
}

export type HasilLogin = { ok: true } | { ok: false; sisaLockoutMs: number }

export function sisaMenit(sisaMs: number): number {
  // Minimal 1 menit agar sisa < 60 detik tidak tampil "0 menit".
  return Math.max(1, Math.ceil(sisaMs / 60_000))
}

export function hitungCooldown(gagal: number): number {
  const pangkat = Math.max(0, Math.min(gagal - BATAS_GAGAL, 20))
  return Math.min(COOLDOWN_AWAL_MS * 2 ** pangkat, COOLDOWN_MAKS_MS)
}
