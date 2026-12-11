/**
 * Login akun kader dan sesi server: verifikasi kredensial ke tabel `users`,
 * cookie JWT httpOnly, dan baris `valid_session`.
 * Dipanggil lewat `src/lib/api/server-fns.ts`, bukan langsung dari route atau client.
 */

import type { AuthUser, LoginCredentials } from './auth'
import type { HasilLogin, StatusLockout } from './login-attempt'
import { BATAS_GAGAL, hitungCooldown, normalkanEmail } from './login-attempt'
import { verifyPassword } from './password.server'
import { SESSION_IDLE_MS, SESSION_TTL_MS } from '@/lib/constants'
import { and, eq, isNull, lt, or, sql } from 'drizzle-orm'
import { createHash, randomBytes } from 'node:crypto'
import { db } from '@/lib/server/db.server'
import { jwtVerify, SignJWT } from 'jose'
import {
  fasilitasKesehatan,
  pinAttempts,
  users,
  validSession,
  wilayahKerja,
} from '@/lib/schema/schema'
import { setCookie } from '@tanstack/react-start/server'

/* ALUR SESI
1. login → verifikasiKredensial → cookie httpOnly "session" (JWT, exp 12 jam) + row valid_session(userId)
2. tiap akses: touchSession = verify JWT + cek row valid_session & users.aktif + geser expiresAt (sliding 1 jam idle)
3. logout / nonaktif / ganti password: hapus row valid_session + bersihkan cache → token lama langsung mati
*/

function getSecretKey(): Buffer {
  const secret = process.env.SECRET_KEY // agar secret tidak ikut terbundel ke client
  if (!secret) throw new Error('SECRET_KEY belum diisi di .env')
  return Buffer.from(secret, 'base64')
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

// Jeda kecil per percobaan login untuk menahan brute-force otomatis.
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function isSecureCookie(): boolean {
  // Secure cookie hanya untuk HTTPS (production). Di development (HTTP localhost) harus false.
  return process.env.NODE_ENV === 'production'
}

/** Berapa lama baris IP dianggap basi dan boleh dihapus. */
const USIA_BARIS_MS = 24 * 60 * 60_000

/**
 * IP pemohon untuk keperluan rate limit.
 *
 * `x-forwarded-for` berisi rantai proxy; yang pertama adalah klien asli. Kalau
 * header tidak ada (mis. dev tanpa proxy), jatuh ke satu nilai tetap.
 */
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

/**
 * Apakah IP ini sedang dalam masa lockout?
 *
 * Fail-OPEN dengan sengaja: kalau tabel `pin_attempts` tidak bisa dibaca,
 * login tetap dicoba agar outage sementara pada tabel rate-limit tidak mengunci
 * seluruh kader.
 */
async function sudahTerkunci(ip: string): Promise<StatusLockout> {
  try {
    const baris = await ambilPercobaan(ip)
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

/**
 * Verifikasi kredensial kader terhadap tabel `users`.
 *
 * Dipisah dari `loginDenganKredensial` supaya kalau skema kredensial berubah
 * (mis. bukan email+password lagi), cukup mengganti strategi lookup dan
 * verifikasi di fungsi ini.
 */
async function verifikasiKredensial(
  credentials: LoginCredentials,
): Promise<AuthUser | null> {
  const email = normalkanEmail(credentials.email)
  const password = credentials.password
  if (!email || !password) {
    // Tetap jalankan verifikasi dummy agar durasi respons seragam.
    await verifyPassword(password || 'x', null)
    return null
  }

  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      nama: users.nama,
      aktif: users.aktif,
      passwordHash: users.passwordHash,
      fasKesId: users.fasKesId,
      fasKes: fasilitasKesehatan.nama,
      kelurahan: wilayahKerja.kelurahan,
      kecamatan: wilayahKerja.kecamatan,
    })
    .from(users)
    .innerJoin(fasilitasKesehatan, eq(users.fasKesId, fasilitasKesehatan.id))
    .innerJoin(
      wilayahKerja,
      eq(fasilitasKesehatan.wilayahKerjaId, wilayahKerja.id),
    )
    .where(eq(users.email, email))
    .limit(1)

  // Selalu jalankan `verifyPassword` walaupun email tidak ada atau akun
  // nonaktif, supaya waktu respons tidak membocorkan status email.
  const cocok = await verifyPassword(password, row?.passwordHash)
  if (!row || !row.aktif || !row.email || !cocok) {
    return null
  }

  return {
    id: row.id,
    email: row.email,
    name: row.nama,
    fasKesId: row.fasKesId,
    fasKes: row.fasKes,
    kelurahan: row.kelurahan,
    kecamatan: row.kecamatan,
  }
}

export async function loginDenganKredensial(
  credentials: LoginCredentials,
): Promise<HasilLogin> {
  await sleep(400)
  const ip = await ipPemohon()

  // Pembersihan bersifat sesekali dan tidak boleh menunda login.
  void bersihkanKedaluwarsa().catch((err) =>
    console.error('[auth] gagal bersihkan baris basi', err),
  )

  const { terkunci, sisaMs } = await sudahTerkunci(ip)
  if (terkunci) return { ok: false, sisaLockoutMs: sisaMs }

  const profile = await verifikasiKredensial(credentials)
  if (!profile) {
    void catatGagal(ip).catch((err) =>
      console.error('[auth] gagal mencatat percobaan gagal', err),
    )
    return { ok: false, sisaLockoutMs: 0 }
  }

  await resetPercobaan(ip).catch((err) =>
    console.error('[auth] gagal reset percobaan', err),
  )

  setCookie('session', await createSessionHelper(profile), {
    httpOnly: true,
    secure: isSecureCookie(),
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  })
  return { ok: true }
}

async function createSessionHelper(profile: AuthUser) {
  const tokenPayload = {
    clientUUID: randomBytes(32).toString('base64url'), // mastiin sessionnya unique per client
    loggedInAt: new Date().toISOString(),
    profile,
  }

  const secretKey = getSecretKey()
  const token = await new SignJWT(tokenPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_TTL_MS / 1000)
    .sign(secretKey)

  await db
    .insert(validSession)
    .values({
      userId: profile.id,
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

// Cache pendek untuk memangkas hop berulang ke DB pada satu page view
// (`beforeLoad` + beberapa server fn berurutan). Menyimpan `profile` terbaru
// hasil join `users`, dan dibersihkan otomatis saat logout / revoke user.
type CacheSesi = {
  expiresAtMs: number
  diisiPukul: number
  profile: AuthUser
}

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
  if (e.expiresAtMs - Date.now() < EXTEND_BEFORE_MS) return null // biarkan query extend jalan
  return e
}

function cacheSesiSimpan(
  tokenHash: string,
  expiresAtMs: number,
  profile: AuthUser,
) {
  if (cacheSesi.size >= CACHE_SESI_MAKS) {
    const palingLama = cacheSesi.keys().next().value
    if (palingLama !== undefined) cacheSesi.delete(palingLama)
  }
  cacheSesi.set(tokenHash, { expiresAtMs, diisiPukul: Date.now(), profile })
}

/**
 * Cabut seluruh sesi milik satu kader (dipanggil saat kader dinonaktifkan atau
 * kata sandinya diubah agar perangkat lama langsung keluar).
 */
export async function revokeUserSessions(userId: string): Promise<void> {
  for (const [key, entry] of cacheSesi.entries()) {
    if (entry.profile.id === userId) cacheSesi.delete(key)
  }
  await db.delete(validSession).where(eq(validSession.userId, userId))
}

function isAuthUserShape(v: unknown): v is AuthUser {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  return typeof o.id === 'string' && o.id.length > 0
}

// Session hanya 1 jam idle. Token palsu / kedaluwarsa / sesi PIN lama tanpa userId / akun nonaktif = logout.
export async function touchSession(
  sessionToken: string,
): Promise<{ profile: AuthUser; expiresAt: Date }> {
  try {
    const { payload } = await jwtVerify(sessionToken, getSecretKey(), {
      algorithms: ['HS256'],
    })
    const jwtProfile = payload.profile
    if (!isAuthUserShape(jwtProfile)) throw new Error('Unauthorized')

    const tokenHash = hashToken(sessionToken)
    const cached = cacheSesiAmbil(tokenHash)
    if (cached) {
      return {
        profile: cached.profile,
        expiresAt: new Date(cached.expiresAtMs),
      }
    }

    const rows = await db.execute(sql`
      WITH extend AS (
        UPDATE valid_session
        SET "expiresAt" = now() + ${SESSION_IDLE_MS / 1000} * interval '1 second'
        WHERE token = ${tokenHash}
          AND user_id = ${jwtProfile.id}
          AND "expiresAt" > now()
          AND "expiresAt" < now() + ${EXTEND_BEFORE_MS / 1000} * interval '1 second'
        RETURNING "expiresAt", user_id
      ),
      aktif AS (
        SELECT
          COALESCE(
            (SELECT extract(epoch FROM "expiresAt") FROM extend),
            (SELECT extract(epoch FROM "expiresAt") FROM valid_session
             WHERE token = ${tokenHash} AND user_id = ${jwtProfile.id} AND "expiresAt" > now())
          ) AS exp
      )
      SELECT
        aktif.exp AS exp,
        u.id AS id,
        u.email AS email,
        u.nama AS nama,
        u."fasKesId" AS "fasKesId",
        f.nama AS "fasKes",
        w.kelurahan AS kelurahan,
        w.kecamatan AS kecamatan
      FROM aktif
      INNER JOIN users u ON u.id = ${jwtProfile.id} AND u.aktif = true
      INNER JOIN fasilitas_kesehatan f ON f.id = u."fasKesId"
      INNER JOIN wilayah_kerja w ON w.id = f."wilayahKerjaId"
      WHERE aktif.exp IS NOT NULL
      LIMIT 1
    `)

    const row = (
      rows as unknown as Array<{
        exp: number | string | null
        id: string
        email: string | null
        nama: string
        fasKesId: number
        fasKes: string
        kelurahan: string
        kecamatan: string
      }>
    )[0]

    if (!row?.exp || !row.email) {
      cacheSesi.delete(tokenHash)
      await db.delete(validSession).where(eq(validSession.token, tokenHash))
      throw new Error('Unauthorized')
    }

    const freshProfile: AuthUser = {
      id: row.id,
      email: row.email,
      name: row.nama,
      fasKesId: Number(row.fasKesId),
      fasKes: row.fasKes,
      kelurahan: row.kelurahan,
      kecamatan: row.kecamatan,
    }
    const expiresAtMs = Number(row.exp) * 1000
    cacheSesiSimpan(tokenHash, expiresAtMs, freshProfile)
    return { profile: freshProfile, expiresAt: new Date(expiresAtMs) }
  } catch (err) {
    console.error('[auth] gagal verifikasi sesi', err)
    throw new Error('Unauthorized')
  }
}

// logout server-side: hapus row, kosongkan cookie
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
