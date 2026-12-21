import type { AuthUser } from './auth'
import type { HasilPin, StatusLockout } from './pin-attempt'
import {
  BATAS_GAGAL,
  hitungCooldown,
  pinBenar as pinBenarKebijakan,
} from './pin-attempt'
import {
  SESSION_IDLE_MS,
  SESSION_PROFILE,
  SESSION_TTL_MS,
} from '@/lib/constants'
import { and, eq, isNull, lt, or, sql } from 'drizzle-orm'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { db } from '@/lib/server/db.server'
import { jwtVerify, SignJWT } from 'jose'
import { pinAttempts, validSession } from '@/lib/schema/schema'
import { setCookie } from '@tanstack/react-start/server'

function getSecretKey(): Buffer {
  const secret = process.env.SECRET_KEY
  if (!secret) throw new Error('SECRET_KEY belum diisi di .env')
  return Buffer.from(secret, 'base64')
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function pinBenar(dariUser: string, dariEnv: string): boolean {
  return pinBenarKebijakan(dariUser, dariEnv, (a, b) =>
    timingSafeEqual(Buffer.from(a), Buffer.from(b)),
  )
}

function isSecureCookie(): boolean {
  return process.env.NODE_ENV === 'production'
}

const USIA_BARIS_MS = 24 * 60 * 60_000

async function ipPemohon(): Promise<string> {
  try {
    const { getRequestHeaders } = await import('@tanstack/react-start/server')
    const header = getRequestHeaders() as unknown as Record<
      string,
      string | undefined
    >
    const rantai = header['x-forwarded-for']
    const pertama = rantai?.split(',')[0]?.trim()
    return pertama && pertama.length > 0 ? pertama.slice(0, 64) : 'lokal'
  } catch {
    return 'lokal'
  }
}

// Sengaja fail-open saat `pin_attempts` tak terbaca agar kios puskesmas tidak terkunci total saat DB gangguan.
async function sudahTerkunci(ip: string): Promise<StatusLockout> {
  try {
    const baris = await ambilPercobaan(ip)
    if (!baris?.terkunciSampai) return { terkunci: false, sisaMs: 0 }
    const sisa = baris.terkunciSampai.getTime() - Date.now()
    return { terkunci: sisa > 0, sisaMs: Math.max(0, sisa) }
  } catch (err) {
    console.error(
      '[pin] gagal cek status lockout, lanjut tanpa rate limit',
      err,
    )
    return { terkunci: false, sisaMs: 0 }
  }
}

type Percobaan = { gagalBerturut: number; terkunciSampai: Date | null } | null

async function ambilPercobaan(ip: string): Promise<Percobaan> {
  const [baris] = await db
    .select()
    .from(pinAttempts)
    .where(eq(pinAttempts.ip, ip))
    .limit(1)
  return baris ?? null
}

async function catatGagal(ip: string): Promise<void> {
  const lalu = await ambilPercobaan(ip)
  const gagal = (lalu?.gagalBerturut ?? 0) + 1
  const terkunci = gagal >= BATAS_GAGAL
  const till = terkunci ? new Date(Date.now() + hitungCooldown(gagal)) : null
  await db
    .insert(pinAttempts)
    .values({
      ip,
      gagalBerturut: gagal,
      terkunciSampai: till,
      terakhirGagal: new Date(),
    })
    .onConflictDoUpdate({
      target: pinAttempts.ip,
      set: {
        gagalBerturut: gagal,
        terkunciSampai: till,
        terakhirGagal: new Date(),
      },
    })
}

async function resetPercobaan(ip: string): Promise<void> {
  await db.delete(pinAttempts).where(eq(pinAttempts.ip, ip))
}

async function bersihkanKedaluwarsa(): Promise<void> {
  const batas = new Date(Date.now() - USIA_BARIS_MS)
  await db
    .delete(pinAttempts)
    .where(
      and(
        lt(pinAttempts.terakhirGagal, batas),
        or(
          isNull(pinAttempts.terkunciSampai),
          lt(pinAttempts.terkunciSampai, new Date()),
        ),
      ),
    )
}

export async function isValidPin(pin: string): Promise<HasilPin> {
  await sleep(1000)
  const ip = await ipPemohon()

  // Sengaja tidak di-await agar pembersihan tidak menunda login.
  void bersihkanKedaluwarsa().catch((err) =>
    console.error('[pin] gagal bersihkan baris basi', err),
  )

  const { terkunci, sisaMs } = await sudahTerkunci(ip)
  if (terkunci) return { ok: false, sisaLockoutMs: sisaMs }

  if (!pinBenar(pin, process.env.PIN ?? '')) {
    void catatGagal(ip).catch((err) =>
      console.error('[pin] gagal mencatat percobaan gagal', err),
    )
    return { ok: false, sisaLockoutMs: 0 }
  }
  await resetPercobaan(ip).catch((err) =>
    console.error('[pin] gagal reset percobaan', err),
  )
  setCookie('session', await createSessionHelper(), {
    httpOnly: true,
    secure: isSecureCookie(),
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  })
  return { ok: true }
}

async function createSessionHelper() {
  const tokenPayload = {
    clientUUID: randomBytes(32).toString('base64url'),
    loggedInAt: new Date().toISOString(),
    profile: SESSION_PROFILE,
  }

  const secretKey = getSecretKey()
  const token = await new SignJWT(tokenPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_TTL_MS / 1000)
    .sign(secretKey)

  await db
    .insert(validSession)
    .values({
      token: hashToken(token),
      expiresAt: new Date(Date.now() + SESSION_IDLE_MS),
    })
    .catch((err) => {
      console.error('[auth] gagal menulis baris sesi', err)
      throw err
    })
  return token
}

const EXTEND_BEFORE_MS = 5 * 60 * 1000

// Cache in-memory memangkas RTT DB (~150 ms) antara `beforeLoad` dan middleware `authSessionToken`.
type CacheSesi = { expiresAtMs: number; diisiPukul: number }

const cacheSesi = new Map<string, CacheSesi>()

const CACHE_SESI_TTL_MS = 30_000
const CACHE_SESI_MAKS = 500

function cacheSesiAmbil(tokenHash: string): CacheSesi | null {
  const e = cacheSesi.get(tokenHash)
  if (!e) return null
  if (Date.now() - e.diisiPukul > CACHE_SESI_TTL_MS) {
    cacheSesi.delete(tokenHash)
    return null
  }
  if (e.expiresAtMs - Date.now() < EXTEND_BEFORE_MS) return null
  return e
}

function cacheSesiSimpan(tokenHash: string, expiresAtMs: number) {
  if (cacheSesi.size >= CACHE_SESI_MAKS) {
    const palingLama = cacheSesi.keys().next().value
    if (palingLama !== undefined) cacheSesi.delete(palingLama)
  }
  cacheSesi.set(tokenHash, { expiresAtMs, diisiPukul: Date.now() })
}

export async function touchSession(
  sessionToken: string,
): Promise<{ profile: AuthUser; expiresAt: Date }> {
  try {
    const { payload } = await jwtVerify(sessionToken, getSecretKey(), {
      algorithms: ['HS256'],
    })
    const profile = payload.profile as AuthUser | undefined
    if (!profile) throw new Error('Unauthorized')

    const tokenHash = hashToken(sessionToken)
    const cached = cacheSesiAmbil(tokenHash)
    if (cached) return { profile, expiresAt: new Date(cached.expiresAtMs) }

    const rows = await db.execute(sql`
            WITH extend AS (
                UPDATE valid_session
                SET "expiresAt" = now() + ${SESSION_IDLE_MS / 1000} * interval '1 second'
                WHERE token = ${tokenHash}
                  AND "expiresAt" > now()
                  AND "expiresAt" < now() + ${EXTEND_BEFORE_MS / 1000} * interval '1 second'
                RETURNING "expiresAt"
            )
            SELECT COALESCE(
                (SELECT extract(epoch from "expiresAt") FROM extend),
                (SELECT extract(epoch from "expiresAt") FROM valid_session
                 WHERE token = ${tokenHash} AND "expiresAt" > now())
            ) AS exp
        `)
    const exp = (rows as unknown as Array<{ exp: number | null }>)[0]?.exp
    if (!exp) {
      cacheSesi.delete(tokenHash)
      await db.delete(validSession).where(eq(validSession.token, tokenHash))
      throw new Error('Unauthorized')
    }
    const expiresAtMs = Number(exp) * 1000
    cacheSesiSimpan(tokenHash, expiresAtMs)
    return { profile, expiresAt: new Date(expiresAtMs) }
  } catch (err) {
    console.error('[auth] gagal verifikasi sesi', err)
    throw new Error('Unauthorized')
  }
}

export async function destroySession(sessionToken?: string) {
  if (sessionToken) {
    const tokenHash = hashToken(sessionToken)
    cacheSesi.delete(tokenHash)
    await db.delete(validSession).where(eq(validSession.token, tokenHash))
  }
  setCookie('session', '', {
    httpOnly: true,
    secure: isSecureCookie(),
    path: '/',
    maxAge: 0,
  })
}
