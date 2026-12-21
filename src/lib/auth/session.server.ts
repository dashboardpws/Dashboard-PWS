import type { AuthUser } from './auth'
import type { HasilLogin, StatusLockout } from './login-policy'
import {
  BATAS_GAGAL,
  BATAS_GAGAL_IP,
  COOLDOWN_AWAL_MS,
  COOLDOWN_MAKS_MS,
  PANJANG_MAKS_PASSWORD,
  isValidEmail,
  normalkanEmail,
} from './login-policy'
import { verifyPassword } from './password.server'
import { SESSION_IDLE_MS, SESSION_TTL_MS } from '@/lib/constants'
import { and, eq, isNull, lt, ne, or, sql } from 'drizzle-orm'
import { createHash, randomBytes } from 'node:crypto'
import { db } from '@/lib/server/db.server'
import { jwtVerify, SignJWT } from 'jose'
import { loginAttempts, users, validSession } from '@/lib/schema/schema'
import {
  getRequestHeaders,
  getRequestIP,
  setCookie,
} from '@tanstack/react-start/server'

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

function isSecureCookie(): boolean {
  // Secure cookie hanya untuk HTTPS (production), harus false di HTTP localhost.
  return process.env.NODE_ENV === 'production'
}

const USIA_BARIS_MS = 24 * 60 * 60_000
const PELUANG_BERSIHKAN = 0.05

function ambilIpPertama(nilai: string | null | undefined): string | null {
  const pertama = nilai?.split(',')[0]?.trim()
  return pertama && pertama.length > 0 ? pertama.slice(0, 64) : null
}

// Prioritaskan header yang ditimpa edge proxy tepercaya sebelum x-forwarded-for.
export function ekstrakIpPemohon(
  headers: Pick<Headers, 'get'>,
  fallbackIp?: string,
): string {
  return (
    ambilIpPertama(headers.get('x-vercel-forwarded-for')) ??
    ambilIpPertama(headers.get('x-real-ip')) ??
    ambilIpPertama(headers.get('x-forwarded-for')) ??
    ambilIpPertama(fallbackIp) ??
    'lokal'
  )
}

function ipPemohon(): string {
  try {
    return ekstrakIpPemohon(getRequestHeaders(), getRequestIP())
  } catch {
    return 'lokal'
  }
}

function kunciPasangan(ip: string, emailNorm: string): string {
  return hashToken(`pair:${ip}:${emailNorm}`)
}

function kunciIp(ip: string): string {
  return hashToken(`ip:${ip}`)
}

// Fail-open agar outage DB rate-limit tidak mengunci seluruh akses puskesmas.
async function sudahTerkunci(kunci: string): Promise<StatusLockout> {
  try {
    const [baris] = await db
      .select({ terkunciSampai: loginAttempts.terkunciSampai })
      .from(loginAttempts)
      .where(eq(loginAttempts.kunci, kunci))
      .limit(1)
    if (!baris?.terkunciSampai) return { terkunci: false, sisaMs: 0 }
    const sisa = baris.terkunciSampai.getTime() - Date.now()
    return { terkunci: sisa > 0, sisaMs: Math.max(0, sisa) }
  } catch (err) {
    console.error(
      '[auth] gagal cek status lockout, lanjut tanpa rate limit',
      err,
    )
    return { terkunci: false, sisaMs: 0 }
  }
}

async function catatGagalAtomik(kunci: string, batas: number): Promise<void> {
  const usiaDetik = USIA_BARIS_MS / 1000
  await db.execute(sql`
    INSERT INTO login_attempts (kunci, gagal_berturut, terkunci_sampai, terakhir_gagal)
    VALUES (${kunci}, 1, NULL, now())
    ON CONFLICT (kunci) DO UPDATE SET
      gagal_berturut = CASE
        WHEN login_attempts.terakhir_gagal < now() - (${usiaDetik} * interval '1 second')
          THEN 1
        ELSE login_attempts.gagal_berturut + 1
      END,
      terkunci_sampai = CASE
        WHEN (
          CASE
            WHEN login_attempts.terakhir_gagal < now() - (${usiaDetik} * interval '1 second')
              THEN 1
            ELSE login_attempts.gagal_berturut + 1
          END
        ) >= ${batas}
          THEN now() + (
            LEAST(
              ${COOLDOWN_AWAL_MS}::double precision * power(
                2,
                LEAST(
                  (
                    CASE
                      WHEN login_attempts.terakhir_gagal < now() - (${usiaDetik} * interval '1 second')
                        THEN 1
                      ELSE login_attempts.gagal_berturut + 1
                    END
                  ) - ${batas},
                  20
                )
              ),
              ${COOLDOWN_MAKS_MS}::double precision
            ) / 1000.0
          ) * interval '1 second'
        ELSE NULL
      END,
      terakhir_gagal = now()
  `)
}

async function resetPercobaan(kunci: string): Promise<void> {
  await db.delete(loginAttempts).where(eq(loginAttempts.kunci, kunci))
}

async function bersihkanKedaluwarsa(): Promise<void> {
  const batas = new Date(Date.now() - USIA_BARIS_MS)
  const sekarang = new Date()
  await Promise.all([
    db
      .delete(loginAttempts)
      .where(
        and(
          lt(loginAttempts.terakhirGagal, batas),
          or(
            isNull(loginAttempts.terkunciSampai),
            lt(loginAttempts.terkunciSampai, sekarang),
          ),
        ),
      ),
    db.delete(validSession).where(lt(validSession.expiresAt, sekarang)),
  ])
}

export async function loginWithEmailPassword(
  email: string,
  password: string,
): Promise<HasilLogin> {
  await sleep(400)

  const ip = ipPemohon()
  const keyIp = kunciIp(ip)

  if (Math.random() < PELUANG_BERSIHKAN) {
    void bersihkanKedaluwarsa().catch((err) =>
      console.error('[auth] gagal bersihkan baris kedaluwarsa', err),
    )
  }

  const lockIp = await sudahTerkunci(keyIp)
  if (lockIp.terkunci) return { ok: false, sisaLockoutMs: lockIp.sisaMs }

  const emailNorm = normalkanEmail(email)
  if (
    !isValidEmail(emailNorm) ||
    !password ||
    password.length > PANJANG_MAKS_PASSWORD
  ) {
    await catatGagalAtomik(keyIp, BATAS_GAGAL_IP).catch((err) =>
      console.error('[auth] gagal mencatat percobaan login gagal (ip)', err),
    )
    return { ok: false, sisaLockoutMs: 0 }
  }

  const keyPair = kunciPasangan(ip, emailNorm)
  const lockPair = await sudahTerkunci(keyPair)
  if (lockPair.terkunci) return { ok: false, sisaLockoutMs: lockPair.sisaMs }

  const [akun] = await db
    .select({
      id: users.id,
      email: users.email,
      nama: users.nama,
      passwordHash: users.passwordHash,
      isAdmin: users.isAdmin,
      aktif: users.aktif,
    })
    .from(users)
    .where(eq(users.email, emailNorm))
    .limit(1)

  // Selalu jalankan scrypt meski akun kosong agar timing tidak membocorkan email terdaftar.
  const cocok = await verifyPassword(password, akun?.passwordHash)

  if (!akun || !akun.aktif || !akun.email || !cocok) {
    await Promise.all([
      catatGagalAtomik(keyPair, BATAS_GAGAL),
      catatGagalAtomik(keyIp, BATAS_GAGAL_IP),
    ]).catch((err) =>
      console.error('[auth] gagal mencatat percobaan login gagal', err),
    )
    return { ok: false, sisaLockoutMs: 0 }
  }

  // Plafon IP sengaja tidak direset agar akun sah tidak bisa menghapus hitungan serangan.
  await resetPercobaan(keyPair).catch((err) =>
    console.error('[auth] gagal reset percobaan login', err),
  )

  const token = await createSessionHelper(akun.id)
  setCookie('session', token, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  })
  return { ok: true }
}

async function createSessionHelper(userId: string) {
  const tokenPayload = {
    clientUUID: randomBytes(32).toString('base64url'),
    loggedInAt: new Date().toISOString(),
  }

  const secretKey = getSecretKey()
  const token = await new SignJWT(tokenPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_TTL_MS / 1000)
    .sign(secretKey)

  await db
    .insert(validSession)
    .values({
      userId,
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

// Cache singkat memangkas round trip ganda dalam satu navigasi; rute admin melewati cache lewat bypassCache.
type CacheSesi = {
  profile: AuthUser
  expiresAtMs: number
  diisiPukul: number
}

const cacheSesi = new Map<string, CacheSesi>()

const CACHE_SESI_TTL_MS = 5_000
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

function cacheSesiSimpan(
  tokenHash: string,
  profile: AuthUser,
  expiresAtMs: number,
) {
  if (cacheSesi.size >= CACHE_SESI_MAKS) {
    const palingLama = cacheSesi.keys().next().value
    if (palingLama !== undefined) cacheSesi.delete(palingLama)
  }
  cacheSesi.set(tokenHash, { profile, expiresAtMs, diisiPukul: Date.now() })
}

interface BarisSesiDb {
  exp: number | string | null
  id: string
  email: string
  nama: string
  is_admin: boolean
}

export async function touchSession(
  sessionToken: string,
  opts?: { bypassCache?: boolean },
): Promise<{ profile: AuthUser; expiresAt: Date }> {
  try {
    const { payload } = await jwtVerify(sessionToken, getSecretKey(), {
      algorithms: ['HS256'],
    })
    const userId = typeof payload.sub === 'string' ? payload.sub : ''
    if (!userId) throw new Error('Unauthorized')

    const tokenHash = hashToken(sessionToken)
    if (!opts?.bypassCache) {
      const cached = cacheSesiAmbil(tokenHash)
      if (cached) {
        return {
          profile: cached.profile,
          expiresAt: new Date(cached.expiresAtMs),
        }
      }
    }

    const rows = await db.execute(sql`
      WITH aktif AS (
        SELECT vs.uid, vs."expiresAt", u.id, u.email, u.nama, u.is_admin
        FROM valid_session vs
        INNER JOIN users u ON u.id = vs.user_id
        WHERE vs.token = ${tokenHash}
          AND vs.user_id = ${userId}
          AND vs."expiresAt" > now()
          AND u.aktif = true
          AND u.email IS NOT NULL
        LIMIT 1
      ),
      extend AS (
        UPDATE valid_session
        SET "expiresAt" = now() + ${SESSION_IDLE_MS / 1000} * interval '1 second'
        WHERE uid IN (SELECT uid FROM aktif)
          AND "expiresAt" < now() + ${EXTEND_BEFORE_MS / 1000} * interval '1 second'
        RETURNING "expiresAt"
      )
      SELECT
        COALESCE(
          (SELECT extract(epoch from "expiresAt") FROM extend),
          (SELECT extract(epoch from "expiresAt") FROM aktif)
        ) AS exp,
        a.id,
        a.email,
        a.nama,
        a.is_admin
      FROM aktif a
    `)

    const baris = (rows as unknown as Array<BarisSesiDb>)[0]
    if (!baris || !baris.exp) {
      cacheSesi.delete(tokenHash)
      await db.delete(validSession).where(eq(validSession.token, tokenHash))
      throw new Error('Unauthorized')
    }

    const profile: AuthUser = {
      id: baris.id,
      email: baris.email,
      name: baris.nama,
      isAdmin: Boolean(baris.is_admin),
    }
    const expiresAtMs = Number(baris.exp) * 1000
    cacheSesiSimpan(tokenHash, profile, expiresAtMs)
    return { profile, expiresAt: new Date(expiresAtMs) }
  } catch (err) {
    console.error('[auth] gagal verifikasi sesi', err)
    throw new Error('Unauthorized')
  }
}

// exceptSessionToken menjaga sesi aktif admin saat ia mengganti sandi/email akunnya sendiri.
export async function revokeUserSessions(
  userId: string,
  opts?: { exceptSessionToken?: string },
): Promise<void> {
  for (const [key, entry] of cacheSesi.entries()) {
    if (entry.profile.id === userId) {
      cacheSesi.delete(key)
    }
  }
  const exceptHash = opts?.exceptSessionToken
    ? hashToken(opts.exceptSessionToken)
    : null
  if (exceptHash) {
    await db
      .delete(validSession)
      .where(
        and(
          eq(validSession.userId, userId),
          ne(validSession.token, exceptHash),
        ),
      )
    return
  }
  await db.delete(validSession).where(eq(validSession.userId, userId))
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
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}
