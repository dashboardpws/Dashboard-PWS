/**
 * Kebijakan lockout dan normalisasi input login — bagian murni, tanpa database.
 *
 * Dipisah dari `src/lib/auth/session.server.ts` supaya bisa diuji tanpa Postgres
 * dan aman diimpor halaman login di sisi browser.
 */

/** Ambang percobaan gagal sebelum IP dikunci. */
export const BATAS_GAGAL = 5

/** Jeda awal saat IP pertama kali dikunci. */
export const COOLDOWN_AWAL_MS = 15_000

/** Plafon jeda, supaya IP yang salah ketik tidak terkunci selamanya. */
export const COOLDOWN_MAKS_MS = 15 * 60_000

/** Panjang minimum kata sandi saat membuat atau mengubah akun kader. */
export const PANJANG_PASSWORD_MIN = 6

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Normalisasi email agar pencocokan saat login dan penyimpanan konsisten. */
export function normalkanEmail(nilai: string): string {
  return nilai.trim().toLowerCase()
}

export function emailValid(nilai: string): boolean {
  return EMAIL_RE.test(normalkanEmail(nilai))
}

/** Status lockout satu IP. `sisaMs` 0 berarti tidak terkunci. */
export interface StatusLockout {
  terkunci: boolean
  sisaMs: number
}

/**
 * Hasil percobaan login.
 *
 * `sisaLockoutMs` hanya diisi kalau alasannya lockout, supaya halaman login
 * bisa membedakan "terlalu banyak mencoba" dari "kredensial salah" tanpa
 * membocorkan apakah email terdaftar atau tidak.
 */
export type HasilLogin = { ok: true } | { ok: false; sisaLockoutMs: number }

/**
 * Sisa lockout dalam menit bulat ke atas, minimal 1.
 *
 * `Math.max(1, ...)` wajib: sisa 30 detik harus tampil "1 menit", bukan "0 menit".
 */
export function sisaMenit(sisaMs: number): number {
  return Math.max(1, Math.ceil(sisaMs / 60_000))
}

/**
 * Jeda lockout untuk kegagalan ke-`gagal`: 15s, 30s, 60s, ... sampai plafon 15
 * menit.
 */
export function hitungCooldown(gagal: number): number {
  const pangkat = Math.max(0, Math.min(gagal - BATAS_GAGAL, 20))
  return Math.min(COOLDOWN_AWAL_MS * 2 ** pangkat, COOLDOWN_MAKS_MS)
}
