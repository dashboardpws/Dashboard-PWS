/**
 * Registry kader dan manajemen akun login per kader.
 *
 * Sumber data tunggal untuk akun kader (`users`): dipakai untuk login,
 * dropdown petugas pencatat di form, daftar kader di Rekap, dan metrik
 * kunjungan per kader. `passwordHash` tidak pernah diproyeksikan keluar
 * modul ini.
 */
import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/server/db.server'
import { fasilitasKesehatan, users, wilayahKerja } from '@/lib/schema/schema'
import {
  PANJANG_PASSWORD_MIN,
  emailValid,
  normalkanEmail,
} from '@/lib/auth/login-attempt'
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
  phone: users.phone,
  aktif: users.aktif,
  fasKesId: users.fasKesId,
  fasKes: sql<string>`${fasilitasKesehatan.nama}`,
  kel: sql<string>`${wilayahKerja.kelurahan}`,
  kecamatan: sql<string>`${wilayahKerja.kecamatan}`,
}

/**
 * Semua kader, urut nama. Dipakai form Kader di /kelola.
 *
 * Kader nonaktif ikut dikembalikan supaya bisa diaktifkan lagi tanpa membuat
 * baris baru; filter "aktif" dilakukan di sisi pemanggil.
 */
export async function listPengguna(): Promise<BarisPengguna[]> {
  return await db
    .select(SELECT_PENGGUNA)
    .from(users)
    .innerJoin(fasilitasKesehatan, eq(users.fasKesId, fasilitasKesehatan.id))
    .innerJoin(
      wilayahKerja,
      eq(fasilitasKesehatan.wilayahKerjaId, wilayahKerja.id),
    )
    .orderBy(users.nama)
}

/**
 * Daftar kader aktif, diproyeksikan ke bentuk `Staff` supaya
 * `computeRekap()` dan `kaderNameOf()` di `src/lib/laporan/rekap-kunjungan-rumah.ts`
 * tidak perlu diubah.
 *
 * @param fasKesId Batasi ke satu fasilitas. null = semua fasilitas.
 */
export async function listKaderAktif(
  fasKesId?: number | null,
): Promise<Staff[]> {
  const baris = await listPengguna()
  return baris
    .filter((u) => u.aktif)
    .filter(
      (u) =>
        fasKesId === null || fasKesId === undefined || u.fasKesId === fasKesId,
    )
    .map((u) => keStaff(u))
}

/**
 * Proyeksi baris `users` ke bentuk `Staff`.
 *
 * `Staff` dipakai ulang karena `computeRekap()` mencocokkan kader lewat
 * `s.posy` dan `s.kel`; bentuk itu persis dengan yang bisa diambil dari
 * `fasilitas_kesehatan` + `wilayah_kerja`, jadi tidak perlu tipe baru.
 */
export function keStaff(u: BarisPengguna): Staff {
  return {
    nama: u.nama,
    kel: u.kel,
    posy: u.fasKes,
    hp: u.phone ?? '',
    username: u.email ?? '',
    on: u.aktif,
  }
}

/**
 * Kader yang boleh jadi petugas pencatat: yang aktif.
 *
 * @param fasKesId Batasi ke satu fasilitas. null = semua fasilitas.
 */
export async function listPetugasOpsi(
  fasKesId?: number | null,
): Promise<OpsiPetugas[]> {
  const baris = await listPengguna()
  return baris
    .filter((u) => u.aktif)
    .filter(
      (u) =>
        fasKesId === null || fasKesId === undefined || u.fasKesId === fasKesId,
    )
    .map((u) => ({ id: u.id, nama: u.nama, fasKes: u.fasKes }))
}

/**
 * Pastikan id yang dikirim benar-benar baris kader yang aktif.
 *
 * Dipanggil sebelum menyimpan survey atau kegiatan. `surveys.petugasId` punya FK
 * ke `users`, jadi id ngawur akan ditolak database dengan pesan yang tidak
 * membantu petugas; lebih baik ditolak di sini dengan alasan yang jelas.
 *
 * Mengembalikan `id` dan `nama` sekaligus. `id` dipakai untuk
 * `surveys.petugasId`; `nama` untuk ditampilkan. Keduanya dikembalikan karena
 * pemanggil hampir selalu butuh keduanya.
 *
 * Parameter dibikin nullable karena pemanggilnya lewat dari payload yang belum
 * divalidasi, jadi `null`/`undefined` itu nilai nyata dan bukan kebetulan.
 */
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
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1)

  if (!baris) throw new Error('Petugas yang dipilih tidak ditemukan.')
  if (!baris.aktif) throw new Error('Petugas yang dipilih sudah dinonaktifkan.')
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

/** True bila nama sudah dipakai kader lain (bukan kader yang sedang diedit). */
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

/** True bila email sudah dipakai akun kader lain. */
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

/**
 * Simpan kader baru atau ubah yang lama beserta kredensial loginnya.
 *
 * `namaLama` = nama sebelum diubah; null berarti baris baru. Kata sandi wajib
 * untuk kader baru; saat mengubah kader lama, kata sandi boleh dikosongkan
 * supaya hash lama tetap dipertahankan. Jika kata sandi diganti, sesi aktif
 * kader dicabut agar perangkat lama wajib login ulang.
 */
export async function simpanPengguna(
  namaLama: string | null,
  data: unknown,
): Promise<BarisPengguna> {
  const rec = asJsonRecord(data)

  const nama = teks(rec.nama)
  if (!nama) throw new Error('Field "nama" wajib diisi.')

  const emailMentah = teks(rec.email)
  if (!emailMentah) throw new Error('Email wajib diisi.')
  if (!emailValid(emailMentah)) throw new Error('Format email tidak valid.')
  const email = normalkanEmail(emailMentah)

  const passwordMentah = typeof rec.password === 'string' ? rec.password : ''

  const fasKesId = Number(rec.fasKesId)
  if (!Number.isInteger(fasKesId) || fasKesId <= 0) {
    throw new Error('Fasilitas kesehatan wajib dipilih.')
  }
  const [fas] = await db
    .select({ id: fasilitasKesehatan.id })
    .from(fasilitasKesehatan)
    .where(eq(fasilitasKesehatan.id, fasKesId))
    .limit(1)
  if (!fas) throw new Error('Fasilitas kesehatan yang dipilih tidak ditemukan.')

  const baseValues = {
    nama,
    email,
    phone: teks(rec.phone) || null,
    aktif: rec.on !== false,
    fasKesId,
  }

  const lama = namaLama ? teks(namaLama) : ''
  if (lama) {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.nama, lama))
      .limit(1)

    if (existing) {
      if (await namaSudahDipakai(nama, existing.id)) {
        throw new Error(`Kader dengan nama "${nama}" sudah ada.`)
      }
      if (await emailSudahDipakai(email, existing.id)) {
        throw new Error(`Email "${email}" sudah dipakai kader lain.`)
      }

      const updateValues: typeof baseValues & { passwordHash?: string } = {
        ...baseValues,
      }
      if (passwordMentah.length > 0) {
        if (passwordMentah.length < PANJANG_PASSWORD_MIN) {
          throw new Error(
            `Kata sandi minimal ${PANJANG_PASSWORD_MIN} karakter.`,
          )
        }
        updateValues.passwordHash = await hashPassword(passwordMentah)
      }

      await db.update(users).set(updateValues).where(eq(users.id, existing.id))
      if (updateValues.passwordHash || !baseValues.aktif) {
        await revokeUserSessions(existing.id)
      }
      const hasil = await ambilSatu(existing.id)
      if (!hasil) throw new Error('Gagal menyimpan kader.')
      return hasil
    }
  }

  if (passwordMentah.length < PANJANG_PASSWORD_MIN) {
    throw new Error(
      `Kata sandi wajib diisi minimal ${PANJANG_PASSWORD_MIN} karakter.`,
    )
  }

  if (await namaSudahDipakai(nama)) {
    throw new Error(`Kader dengan nama "${nama}" sudah ada.`)
  }
  if (await emailSudahDipakai(email)) {
    throw new Error(`Email "${email}" sudah dipakai kader lain.`)
  }

  const passwordHash = await hashPassword(passwordMentah)

  const [inserted] = await db
    .insert(users)
    .values({ ...baseValues, passwordHash })
    .returning({
      id: users.id,
    })
  if (!inserted) throw new Error('Gagal menyimpan kader.')
  const hasil = await ambilSatu(inserted.id)
  if (!hasil) throw new Error('Gagal menyimpan kader.')
  return hasil
}

/**
 * Nonaktifkan / aktifkan kader.
 *
 * Soft delete: barisnya tetap ada karena `audit_logs.userId` menunjuk ke sana.
 * Saat dinonaktifkan, seluruh sesi aktif kader langsung dicabut.
 */
export async function setPenggunaAktif(
  nama: string,
  aktif: boolean,
): Promise<void> {
  const ada = await db
    .update(users)
    .set({ aktif })
    .where(eq(users.nama, nama))
    .returning({ id: users.id })
  if (ada.length === 0) throw new Error('Kader tidak ditemukan.')
  if (!aktif) {
    await revokeUserSessions(ada[0]!.id)
  }
}

async function ambilSatu(id: string): Promise<BarisPengguna | null> {
  const [baris] = await db
    .select(SELECT_PENGGUNA)
    .from(users)
    .innerJoin(fasilitasKesehatan, eq(users.fasKesId, fasilitasKesehatan.id))
    .innerJoin(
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
