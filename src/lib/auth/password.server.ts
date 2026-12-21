import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const SCRYPT_N = 32_768
const SCRYPT_R = 8
const SCRYPT_P = 1
const KEY_LEN = 64
const SALT_BYTES = 16
// 128 * N * r * p = 32 MB pada N=32768, r=8, p=1.
const MAXMEM = 128 * 1024 * 1024

const MIN_N = 1_024
const MAX_N = 1 << 18
const MAX_R = 16
const MAX_P = 4

// Tetap jalankan scrypt saat akun kosong/rusak agar timing tidak membocorkan email terdaftar.
const DUMMY_SALT = '00000000000000000000000000000000'
const DUMMY_HASH = '0'.repeat(KEY_LEN * 2)

function deriveKey(
  password: string,
  saltHex: string,
  cost: { N: number; r: number; p: number },
  keyLen: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      Buffer.from(saltHex, 'hex'),
      keyLen,
      { N: cost.N, r: cost.r, p: cost.p, maxmem: MAXMEM },
      (err, derivedKey) => {
        if (err) reject(err)
        else resolve(derivedKey)
      },
    )
  })
}

export async function hashPassword(password: string): Promise<string> {
  const saltHex = randomBytes(SALT_BYTES).toString('hex')
  const derived = await deriveKey(
    password,
    saltHex,
    { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
    KEY_LEN,
  )
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${saltHex}$${derived.toString('hex')}`
}

interface ParsedHash {
  N: number
  r: number
  p: number
  saltHex: string
  hashHex: string
}

function isPowerOfTwo(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0
}

function parseHash(stored: string | null | undefined): ParsedHash | null {
  if (!stored) return null
  const parts = stored.split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') return null

  const N = Number(parts[1])
  const r = Number(parts[2])
  const p = Number(parts[3])
  const saltHex = parts[4] ?? ''
  const hashHex = parts[5] ?? ''

  if (
    !Number.isInteger(N) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    N < MIN_N ||
    N > MAX_N ||
    !isPowerOfTwo(N) ||
    r < 1 ||
    r > MAX_R ||
    p < 1 ||
    p > MAX_P ||
    128 * N * r * p > MAXMEM
  ) {
    return null
  }
  if (
    saltHex.length < 16 ||
    saltHex.length % 2 !== 0 ||
    !/^[0-9a-f]+$/i.test(saltHex)
  ) {
    return null
  }
  if (
    hashHex.length < 32 ||
    hashHex.length % 2 !== 0 ||
    !/^[0-9a-f]+$/i.test(hashHex)
  ) {
    return null
  }

  return { N, r, p, saltHex, hashHex }
}

export async function verifyPassword(
  password: string,
  storedHash: string | null | undefined,
): Promise<boolean> {
  const parsed = parseHash(storedHash)
  if (!parsed) {
    await deriveKey(
      password,
      DUMMY_SALT,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      KEY_LEN,
    )
    const dummyBuf = Buffer.from(DUMMY_HASH, 'hex')
    timingSafeEqual(dummyBuf, dummyBuf)
    return false
  }

  const expected = Buffer.from(parsed.hashHex, 'hex')
  const actual = await deriveKey(
    password,
    parsed.saltHex,
    { N: parsed.N, r: parsed.r, p: parsed.p },
    expected.length,
  )
  if (actual.length !== expected.length) return false
  return timingSafeEqual(actual, expected)
}
