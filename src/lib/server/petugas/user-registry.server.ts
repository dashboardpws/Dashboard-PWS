import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/server/db.server'
import { fasilitasKesehatan, users, wilayahKerja } from '@/lib/schema/schema'
import type { Staff } from '@/lib/petugas/staff'
import type {
  BarisPengguna,
  OpsiFasilitas,
  OpsiPetugas,
} from '@/lib/petugas/user-registry'

const SELECT_PENGGUNA = {
  id: users.id,
  nama: users.nama,
  phone: users.phone,
  aktif: users.aktif,
  fasKesId: users.fasKesId,
  fasKes: sql<string>`${fasilitasKesehatan.nama}`,
  kel: sql<string>`${wilayahKerja.kelurahan}`,
  kecamatan: sql<string>`${wilayahKerja.kecamatan}`,
}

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

export function keStaff(u: BarisPengguna): Staff {
  return {
    nama: u.nama,
    kel: u.kel,
    posy: u.fasKes,
    hp: u.phone ?? '',
    on: u.aktif,
  }
}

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

// Cek unik manual karena users.nama belum punya constraint unique di DB dan kaderNameOf() mencocokkan lewat nama.
export async function simpanPengguna(
  id: string | null,
  data: unknown,
): Promise<BarisPengguna> {
  const rec = asJsonRecord(data)

  const nama = teks(rec.nama)
  if (!nama) throw new Error('Field "nama" wajib diisi.')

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

  const values = {
    nama,
    phone: teks(rec.phone) || null,
    aktif: rec.on !== false,
    fasKesId,
  }

  const targetId = id ? teks(id) : ''
  if (targetId) {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, targetId))
      .limit(1)

    if (!existing) throw new Error('Kader tidak ditemukan.')
    if (await namaSudahDipakai(nama, existing.id)) {
      throw new Error(`Kader dengan nama "${nama}" sudah ada.`)
    }
    await db.update(users).set(values).where(eq(users.id, existing.id))
    const hasil = await ambilSatu(existing.id)
    if (!hasil) throw new Error('Gagal menyimpan kader.')
    return hasil
  }

  if (await namaSudahDipakai(nama)) {
    throw new Error(`Kader dengan nama "${nama}" sudah ada.`)
  }

  const [inserted] = await db.insert(users).values(values).returning({
    id: users.id,
  })
  if (!inserted) throw new Error('Gagal menyimpan kader.')
  const hasil = await ambilSatu(inserted.id)
  if (!hasil) throw new Error('Gagal menyimpan kader.')
  return hasil
}

// Soft delete agar referensi audit_logs.userId tetap utuh.
export async function setPenggunaAktif(
  id: string,
  aktif: boolean,
): Promise<void> {
  const ada = await db
    .update(users)
    .set({ aktif })
    .where(eq(users.id, id))
    .returning({ id: users.id })
  if (ada.length === 0) throw new Error('Kader tidak ditemukan.')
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
