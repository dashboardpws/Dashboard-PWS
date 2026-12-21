import { createHash, timingSafeEqual } from 'node:crypto'

// Hanya baca header Bearer (query string bocor ke log/proxy) dan hash lebih dulu agar beda panjang tidak bocor sebelum timingSafeEqual.
export function bearerCronCocok(
  header: string | null | undefined,
  secret: string | undefined,
): boolean {
  if (!secret) return false

  const auth = (header ?? '').trim()
  if (!auth.toLowerCase().startsWith('bearer ')) return false

  const token = auth.slice(7).trim()
  if (!token) return false

  return sama(token, secret)
}

function hash(nilai: string): Buffer {
  return createHash('sha256').update(nilai).digest()
}

function sama(a: string, b: string): boolean {
  return timingSafeEqual(hash(a), hash(b))
}
