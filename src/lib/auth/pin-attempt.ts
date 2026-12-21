export const BATAS_GAGAL = 5

export const COOLDOWN_AWAL_MS = 15_000

export const COOLDOWN_MAKS_MS = 15 * 60_000

// Buang nol awal agar input dan env tetap cocok bila salah satu sisi menanggalkannya.
export function normalkanPin(nilai: string): string {
  return nilai.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
}

// Cek panjang dulu karena `timingSafeEqual` melempar jika beda; fallback loop menjaga modul bebas `node:crypto`.
export function pinBenar(
  dariUser: string,
  dariEnv: string,
  bandingkanSamaPanjang?: (a: string, b: string) => boolean,
): boolean {
  const a = normalkanPin(dariUser)
  const b = normalkanPin(dariEnv)
  if (a.length === 0 || b.length === 0) return false
  if (a.length !== b.length) return false
  if (bandingkanSamaPanjang) return bandingkanSamaPanjang(a, b)
  let beda = 0
  for (let i = 0; i < a.length; i += 1) {
    beda |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return beda === 0
}

export interface StatusLockout {
  terkunci: boolean
  sisaMs: number
}

export type HasilPin = { ok: true } | { ok: false; sisaLockoutMs: number }

// Minimal 1 menit agar sisa <60 detik tidak tampil "0 menit".
export function sisaMenit(sisaMs: number): number {
  return Math.max(1, Math.ceil(sisaMs / 60_000))
}

export function hitungCooldown(gagal: number): number {
  const pangkat = Math.max(0, Math.min(gagal - BATAS_GAGAL, 20))
  return Math.min(COOLDOWN_AWAL_MS * 2 ** pangkat, COOLDOWN_MAKS_MS)
}
