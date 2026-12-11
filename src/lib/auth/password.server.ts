/**
 * Hashing dan verifikasi kata sandi di server memakai `node:crypto` scrypt.
 *
 * Dipisah ke modul sendiri agar skema penyimpanan kredensial terisolasi —
 * jika metode login atau algoritma hash berubah di masa depan, cukup ubah
 * batas ini tanpa menyentuh alur sesi atau UI.
 */
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const PREFIX = 'scrypt'
const SALT_BYTES = 16
const KEY_BYTES = 64

// Hash palsu untuk menyamakan waktu proses saat email tidak ditemukan atau
// akun belum punya kata sandi, supaya penyerang tidak bisa menebak keberadaan
// email dari selisih waktu respons.
const DUMMY_SALT = '00000000000000000000000000000000'
const DUMMY_KEY = '0'.repeat(KEY_BYTES * 2)

function deriveKey(password: string, saltHex: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, saltHex, KEY_BYTES, (err, derivedKey) => {
      if (err) reject(err)
      else resolve(derivedKey)
    })
  })
}

export async function hashPassword(password: string): Promise<string> {
  const saltHex = randomBytes(SALT_BYTES).toString('hex')
  const derived = await deriveKey(password, saltHex)
  return `${PREFIX}$${saltHex}$${derived.toString('hex')}`
}

export async function verifyPassword(
  password: string,
  storedHash: string | null | undefined,
): Promise<boolean> {
  if (!password) return false

  const parts = storedHash?.split('$')
  const formatValid =
    parts?.length === 3 &&
    parts[0] === PREFIX &&
    parts[1]!.length > 0 &&
    parts[2]!.length === KEY_BYTES * 2 &&
    /^[0-9a-f]+$/i.test(parts[2]!)

  if (!formatValid) {
    // Tetap jalankan scrypt supaya durasi penolakan seragam.
    await deriveKey(password, DUMMY_SALT)
    timingSafeEqual(
      Buffer.from(DUMMY_KEY, 'hex'),
      Buffer.from(DUMMY_KEY, 'hex'),
    )
    return false
  }

  const [, saltHex, expectedHex] = parts
  const derived = await deriveKey(password, saltHex!)
  const expected = Buffer.from(expectedHex!, 'hex')
  if (derived.length !== expected.length) return false
  return timingSafeEqual(derived, expected)
}
