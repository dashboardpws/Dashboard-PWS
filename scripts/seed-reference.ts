import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/server/db.server'
import { fasilitasKesehatan, users, wilayahKerja } from '@/lib/schema/schema'

const KECAMATAN = 'PANGGUNGREJO'

/** Nama harus cocok dengan `POSY` di `src/lib/constants.ts` agar konsisten dengan filter dan dropdown. */
const FASILITAS_AWAL: ReadonlyArray<{ nama: string; kelurahan: string }> = [
  { nama: 'Melati 1', kelurahan: 'Trajeng' },
  { nama: 'Mawar 2', kelurahan: 'Tambaan' },
  { nama: 'Kenanga', kelurahan: 'Ngemplakrejo' },
  { nama: 'Flamboyan', kelurahan: 'Mayangan' },
]

/** Agus Wijaya sengaja `aktif: false` untuk mempertahankan status nonaktif data awal agar tidak ikut terhitung di rekap. */
const PENGGUNA_AWAL: ReadonlyArray<{
  nama: string
  phone: string | null
  aktif: boolean
  fasilitas: string
}> = [
  {
    nama: 'Siti Aminah',
    phone: '0812-0000-02',
    aktif: true,
    fasilitas: 'Melati 1',
  },
  {
    nama: 'Siti Nurhaliza',
    phone: '0812-0000-03',
    aktif: true,
    fasilitas: 'Kenanga',
  },
  {
    nama: 'Budi Santoso',
    phone: '0812-0000-04',
    aktif: true,
    fasilitas: 'Mawar 2',
  },
  {
    nama: 'Dewi Lestari',
    phone: '0812-0000-05',
    aktif: true,
    fasilitas: 'Flamboyan',
  },
  {
    nama: 'Agus Wijaya',
    phone: '0812-0000-06',
    aktif: false,
    fasilitas: 'Flamboyan',
  },
]

export interface LaporanReference {
  wilayahBaru: string[]
  fasilitasBaru: string[]
  penggunaBaru: string[]
  dilewati: string[]
}

async function seedWilayahKerja(): Promise<{
  dibuat: string[]
  dilewati: string[]
}> {
  const dibuat: string[] = []
  const dilewati: string[] = []

  const target = new Set(FASILITAS_AWAL.map((f) => f.kelurahan))
  for (const kelurahan of target) {
    const [ada] = await db
      .select({ id: wilayahKerja.id })
      .from(wilayahKerja)
      .where(
        and(
          eq(wilayahKerja.kecamatan, KECAMATAN),
          eq(wilayahKerja.kelurahan, kelurahan),
        ),
      )
      .limit(1)
    if (ada) {
      dilewati.push(kelurahan)
      continue
    }
    await db
      .insert(wilayahKerja)
      .values({ kecamatan: KECAMATAN, kelurahan })
      .onConflictDoNothing()
    dibuat.push(kelurahan)
  }

  return { dibuat, dilewati }
}

/** `fasilitas_kesehatan` tidak punya unique constraint, jadi idempotensi dicek manual lewat SELECT `(nama, fasKesType, wilayahKerjaId)`. */
async function seedFasilitas(
  wilayahId: Map<string, number>,
): Promise<{ dibuat: string[]; dilewati: string[] }> {
  const dibuat: string[] = []
  const dilewati: string[] = []

  for (const f of FASILITAS_AWAL) {
    const wilayahKerjaId = wilayahId.get(f.kelurahan)
    if (!wilayahKerjaId)
      throw new Error(`Wilayah kerja "${f.kelurahan}" gagal dibuat.`)

    const [ada] = await db
      .select({ id: fasilitasKesehatan.id })
      .from(fasilitasKesehatan)
      .where(
        and(
          eq(fasilitasKesehatan.nama, f.nama),
          eq(fasilitasKesehatan.fasKesType, 'Posyandu'),
          eq(fasilitasKesehatan.wilayahKerjaId, wilayahKerjaId),
        ),
      )
      .limit(1)
    if (ada) {
      dilewati.push(f.nama)
      continue
    }
    await db.insert(fasilitasKesehatan).values({
      nama: f.nama,
      fasKesType: 'Posyandu',
      wilayahKerjaId,
      alamat: '',
    })
    dibuat.push(f.nama)
  }

  return { dibuat, dilewati }
}

/** `users` tidak punya unique pada `nama`, jadi dicek manual sebelum insert. */
async function seedPengguna(
  fasilitasId: Map<string, number>,
): Promise<{ dibuat: string[]; dilewati: string[] }> {
  const dibuat: string[] = []
  const dilewati: string[] = []

  for (const p of PENGGUNA_AWAL) {
    const fasKesId = fasilitasId.get(p.fasilitas)
    if (!fasKesId) throw new Error(`Fasilitas "${p.fasilitas}" gagal dibuat.`)

    const [ada] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.nama, p.nama))
      .limit(1)
    if (ada) {
      dilewati.push(p.nama)
      continue
    }
    await db.insert(users).values({
      nama: p.nama,
      phone: p.phone,
      aktif: p.aktif,
      fasKesId,
    })
    dibuat.push(p.nama)
  }

  return { dibuat, dilewati }
}

export async function seedReferenceData(): Promise<LaporanReference> {
  const wilayah = await seedWilayahKerja()

  const barisWilayah = await db
    .select({ id: wilayahKerja.id, kelurahan: wilayahKerja.kelurahan })
    .from(wilayahKerja)
    .where(eq(wilayahKerja.kecamatan, KECAMATAN))
  const wilayahId = new Map(barisWilayah.map((w) => [w.kelurahan, w.id]))

  const fasilitas = await seedFasilitas(wilayahId)

  const barisFasilitas = await db
    .select({ id: fasilitasKesehatan.id, nama: fasilitasKesehatan.nama })
    .from(fasilitasKesehatan)
  const fasilitasId = new Map(barisFasilitas.map((f) => [f.nama, f.id]))

  const pengguna = await seedPengguna(fasilitasId)

  const [petugas] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(users)
    .where(eq(users.aktif, true))
  if (!petugas || petugas.n === 0) {
    throw new Error('Tidak ada akun petugas aktif setelah seeding.')
  }

  return {
    wilayahBaru: wilayah.dibuat,
    fasilitasBaru: fasilitas.dibuat,
    penggunaBaru: pengguna.dibuat,
    dilewati: [
      ...wilayah.dilewati,
      ...fasilitas.dilewati,
      ...pengguna.dilewati,
    ],
  }
}
