import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/server/db.server'
import { fasilitasKesehatan, users, wilayahKerja } from '@/lib/schema/schema'
import {
  isValidEmail,
  normalkanEmail,
  validasiPasswordBaru,
} from '@/lib/auth/login-policy'
import { hashPassword } from '@/lib/auth/password.server'
import { revokeUserSessions } from '@/lib/auth/session.server'
import type { Staff } from '@/lib/petugas/staff'
import type {
  BarisPengguna,
  OpsiFasilitas,
  OpsiPetugas,
} from '@/lib/petugas/user-registry'

const SELECT_PENGGUNA = {
  id: users.id,
  nama: users.nama,
  email: users.email,
  hasPassword: sql<boolean>`(${users.passwordHash} IS NOT NULL)`,
  isAdmin: users.isAdmin,
  phone: users.phone,
  aktif: users.aktif,
  fasKesId: users.fasKesId,
  fasKes: sql<string | null>`${fasilitasKesehatan.nama}`,
  kel: sql<string | null>`${wilayahKerja.kelurahan}`,
  kecamatan: sql<string | null>`${wilayahKerja.kecamatan}`,
}

export async function listPengguna(): Promise<BarisPengguna[]> {
  return await db
    .select(SELECT_PENGGUNA)
    .from(users)
    // leftJoin agar akun admin murni (fasKesId null) tetap tampil di /kelola.
    .leftJoin(fasilitasKesehatan, eq(users.fasKesId, fasilitasKesehatan.id))
    .leftJoin(
      wilayahKerja,
      eq(fasilitasKesehatan.wilayahKerjaId, wilayahKerja.id),
    )
    .orderBy(users.nama)
}

export async function wilayahUntukPengguna(
  userId: string,
): Promise<{ kelurahan: string; kecamatan: string }> {
  const [row] = await db
    .select({
      kelurahan: wilayahKerja.kelurahan,
      kecamatan: wilayahKerja.kecamatan,
    })
    .from(users)
    .innerJoin(fasilitasKesehatan, eq(users.fasKesId, fasilitasKesehatan.id))
    .innerJoin(
      wilayahKerja,
      eq(fasilitasKesehatan.wilayahKerjaId, wilayahKerja.id),
    )
    .where(eq(users.id, userId))
    .limit(1)
  if (!row) throw new Error('Akun kader belum memiliki wilayah kerja.')
  return row
}

export async function listKaderAktif(
  fasKesId?: number | null,
  kelurahan?: string,
): Promise<Staff[]> {
  const baris = await listPengguna()
  return baris
    .filter(
      (u) =>
        u.aktif && u.fasKesId !== null && u.fasKes !== null && u.kel !== null,
    )
    .filter(
      (u) =>
        fasKesId === null || fasKesId === undefined || u.fasKesId === fasKesId,
    )
    .filter(
      (u) =>
        !kelurahan ||
        (u.kel ?? '').localeCompare(kelurahan, 'id', {
          sensitivity: 'base',
        }) === 0,
    )
    .map((u) => keStaff(u))
}

export function keStaff(u: BarisPengguna): Staff {
  return {
    nama: u.nama,
    kel: u.kel ?? '',
    posy: u.fasKes ?? '',
    on: u.aktif,
  }
}

export async function listPetugasOpsi(
  fasKesId?: number | null,
  kelurahan?: string,
): Promise<OpsiPetugas[]> {
  const baris = await listPengguna()
  return baris
    .filter((u) => u.aktif && u.fasKesId !== null && u.fasKes !== null)
    .filter(
      (u) =>
        fasKesId === null || fasKesId === undefined || u.fasKesId === fasKesId,
    )
    .filter(
      (u) =>
        !kelurahan ||
        (u.kel ?? '').localeCompare(kelurahan, 'id', {
          sensitivity: 'base',
        }) === 0,
    )
    .map((u) => ({ id: u.id, nama: u.nama, fasKes: u.fasKes! }))
}

export async function pastikanPetugasValid(
  petugasId: string | null | undefined,
): Promise<{ id: string; nama: string }> {
  const id = (petugasId ?? '').trim()
  if (!id) throw new Error('Petugas wajib dipilih sebelum menyimpan.')

  const [baris] = await db
    .select({
      id: users.id,
      nama: users.nama,
      aktif: users.aktif,
      fasKesId: users.fasKesId,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1)

  if (!baris) throw new Error('Petugas yang dipilih tidak ditemukan.')
  if (!baris.aktif) throw new Error('Petugas yang dipilih sudah dinonaktifkan.')
  if (baris.fasKesId === null) {
    throw new Error(
      'Akun admin tanpa fasilitas kesehatan tidak dapat dipilih sebagai petugas.',
    )
  }
  return { id: baris.id, nama: baris.nama }
}

function asJsonRecord(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) {
    throw new Error('Data pengguna tidak valid.')
  }
  return v as Record<string, unknown>
}

function teks(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v.trim() : fallback
}

async function namaSudahDipakai(
  nama: string,
  kecualiId?: string,
): Promise<boolean> {
  const baris = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.nama, nama))
    .limit(1)
  return baris.length > 0 && baris[0]!.id !== kecualiId
}

async function emailSudahDipakai(
  email: string,
  kecualiId?: string,
): Promise<boolean> {
  const baris = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)
  return baris.length > 0 && baris[0]!.id !== kecualiId
}

export async function simpanPengguna(
  id: string | null,
  data: unknown,
  opts?: { actorId?: string | null; currentSessionToken?: string },
): Promise<BarisPengguna> {
  const rec = asJsonRecord(data)

  const nama = teks(rec.nama)
  if (!nama) throw new Error('Field "nama" wajib diisi.')

  const email = normalkanEmail(teks(rec.email))
  if (!email) throw new Error('Email wajib diisi.')
  if (!isValidEmail(email)) throw new Error('Format email tidak valid.')

  const passwordMentah = typeof rec.password === 'string' ? rec.password : ''

  const existing = id
    ? ((
        await db
          .select({
            id: users.id,
            email: users.email,
            isAdmin: users.isAdmin,
            passwordHash: users.passwordHash,
          })
          .from(users)
          .where(eq(users.id, id))
          .limit(1)
      )[0] ?? null)
    : null

  if (id && !existing) {
    throw new Error('Akun pengguna tidak ditemukan.')
  }

  if (
    existing &&
    opts?.actorId &&
    existing.id === opts.actorId &&
    rec.on === false
  ) {
    throw new Error('Tidak dapat menonaktifkan akun yang sedang Anda pakai.')
  }

  const rawFasKesId = rec.fasKesId
  let fasKesId: number | null = null
  if (rawFasKesId !== null && rawFasKesId !== undefined && rawFasKesId !== '') {
    const parsed = Number(rawFasKesId)
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error('Fasilitas kesehatan tidak valid.')
    }
    const [fas] = await db
      .select({ id: fasilitasKesehatan.id })
      .from(fasilitasKesehatan)
      .where(eq(fasilitasKesehatan.id, parsed))
      .limit(1)
    if (!fas) {
      throw new Error('Fasilitas kesehatan yang dipilih tidak ditemukan.')
    }
    fasKesId = parsed
  } else if (!existing?.isAdmin) {
    throw new Error('Fasilitas kesehatan wajib dipilih.')
  }

  let passwordHashBaru: string | undefined
  if (passwordMentah.length > 0) {
    const errPw = validasiPasswordBaru(passwordMentah)
    if (errPw) throw new Error(errPw)
    passwordHashBaru = await hashPassword(passwordMentah)
  } else if (!existing || !existing.passwordHash) {
    throw new Error('Kata sandi wajib diisi untuk akun ini.')
  }

  if (existing) {
    if (await namaSudahDipakai(nama, existing.id)) {
      throw new Error(`Pengguna dengan nama "${nama}" sudah ada.`)
    }
    if (await emailSudahDipakai(email, existing.id)) {
      throw new Error(`Email "${email}" sudah dipakai akun lain.`)
    }

    await db
      .update(users)
      .set({
        nama,
        email,
        phone: teks(rec.phone) || null,
        aktif: rec.on !== false,
        fasKesId,
        ...(passwordHashBaru ? { passwordHash: passwordHashBaru } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing.id))

    const emailBerubah = (existing.email ?? '') !== email
    const dinonaktifkan = rec.on === false
    if (passwordHashBaru || emailBerubah || dinonaktifkan) {
      // Pertahankan sesi aktif admin saat ia mengubah akunnya sendiri agar reload /kelola tidak langsung 401.
      const keepCurrent =
        !dinonaktifkan &&
        opts?.actorId === existing.id &&
        opts.currentSessionToken
          ? { exceptSessionToken: opts.currentSessionToken }
          : undefined
      await revokeUserSessions(existing.id, keepCurrent)
    }

    const hasil = await ambilSatu(existing.id)
    if (!hasil) throw new Error('Gagal menyimpan pengguna.')
    return hasil
  }

  if (await namaSudahDipakai(nama)) {
    throw new Error(`Pengguna dengan nama "${nama}" sudah ada.`)
  }
  if (await emailSudahDipakai(email)) {
    throw new Error(`Email "${email}" sudah dipakai akun lain.`)
  }

  const [inserted] = await db
    .insert(users)
    .values({
      nama,
      email,
      passwordHash: passwordHashBaru!,
      isAdmin: false,
      phone: teks(rec.phone) || null,
      aktif: rec.on !== false,
      fasKesId,
    })
    .returning({ id: users.id })

  if (!inserted) throw new Error('Gagal menyimpan pengguna.')
  const hasil = await ambilSatu(inserted.id)
  if (!hasil) throw new Error('Gagal menyimpan pengguna.')
  return hasil
}

// Soft delete agar referensi audit_logs.userId dan surveys.petugasId tetap utuh.
export async function setPenggunaAktif(
  id: string,
  aktif: boolean,
  actorId?: string | null,
): Promise<void> {
  if (!aktif && actorId && id === actorId) {
    throw new Error('Tidak dapat menonaktifkan akun yang sedang Anda pakai.')
  }
  const ada = await db
    .update(users)
    .set({ aktif, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning({ id: users.id })
  if (ada.length === 0) throw new Error('Pengguna tidak ditemukan.')
  if (!aktif) {
    await revokeUserSessions(id)
  }
}

async function ambilSatu(id: string): Promise<BarisPengguna | null> {
  const [baris] = await db
    .select(SELECT_PENGGUNA)
    .from(users)
    .leftJoin(fasilitasKesehatan, eq(users.fasKesId, fasilitasKesehatan.id))
    .leftJoin(
      wilayahKerja,
      eq(fasilitasKesehatan.wilayahKerjaId, wilayahKerja.id),
    )
    .where(eq(users.id, id))
    .limit(1)
  return baris ?? null
}

export async function listFasKes(): Promise<OpsiFasilitas[]> {
  return await db
    .select({
      id: fasilitasKesehatan.id,
      nama: fasilitasKesehatan.nama,
      kel: sql<string>`${wilayahKerja.kelurahan}`,
      kecamatan: sql<string>`${wilayahKerja.kecamatan}`,
      tipe: fasilitasKesehatan.fasKesType,
    })
    .from(fasilitasKesehatan)
    .innerJoin(
      wilayahKerja,
      eq(fasilitasKesehatan.wilayahKerjaId, wilayahKerja.id),
    )
    .orderBy(wilayahKerja.kelurahan, fasilitasKesehatan.nama)
}

export async function querySurveyors() {
  return listPetugasOpsi(null)
}
