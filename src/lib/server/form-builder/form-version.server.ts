import { and, count, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/server/db.server'
import { formVersions, forms, surveys } from '@/lib/schema/schema'
import { parseFormDefinition } from '@/lib/form-builder/form-schema'
import {
  validasiEdisiVersi,
  validasiHapusDraftVersi,
  validasiTerbitkanVersi,
} from '@/lib/service/form-builder/validasi'
import type {
  HasilValidasi,
  KodeValidasi,
  RingkasanHapusDraft,
} from '@/lib/service/form-builder/validasi'
import { catatAudit } from './audit.server'

export class KesalahanValidasi extends Error {
  readonly kode: KodeValidasi
  readonly status = 400

  constructor(hasil: Extract<HasilValidasi, { ok: false }>) {
    super(hasil.pesan)
    this.name = 'KesalahanValidasi'
    this.kode = hasil.kode
  }
}

function pastikan(hasil: HasilValidasi): void {
  if (!hasil.ok) throw new KesalahanValidasi(hasil)
}

function hitungStruktur(schemaValue: unknown) {
  const schema = parseFormDefinition(schemaValue)
  return {
    jumlahSection: schema.sections.length,
    jumlahField: schema.sections.reduce(
      (total, section) => total + section.fields.length,
      0,
    ),
  }
}

type Db = typeof db
type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0]
type Executor = Db | DbTx

async function ambilStatusVersi(
  executor: Pick<Db, 'select'>,
  formVersionId: string,
): Promise<string | null> {
  const baris = await executor
    .select({ status: formVersions.status })
    .from(formVersions)
    .where(eq(formVersions.id, formVersionId))
    .limit(1)
  return baris[0]?.status ?? null
}

export async function assertVersiBisaDiubah(
  formVersionId: string,
  executor: Pick<Db, 'select'> = db,
): Promise<void> {
  pastikan(validasiEdisiVersi(await ambilStatusVersi(executor, formVersionId)))
}

export async function terbitkanVersiForm(
  formVersionId: string,
  opts: { actorId?: string | null; now?: Date } = {},
): Promise<{ formId: number; version: number; publishedAt: Date }> {
  const now = opts.now ?? new Date()

  const hasil = await db.transaction(async (tx) => {
    // Kunci baris agar dua publish paralel tidak sama-sama membaca status lama.
    await tx.execute(
      sql`select 1 from form_versions where id = ${formVersionId} for update`,
    )

    const target = await tx
      .select({
        formId: formVersions.formId,
        version: formVersions.version,
        status: formVersions.status,
      })
      .from(formVersions)
      .where(eq(formVersions.id, formVersionId))
      .limit(1)

    const versi = target[0]
    if (!versi) {
      throw new KesalahanValidasi({
        ok: false,
        kode: 'VERSI_TIDAK_ADA',
        pesan: 'Form versi tidak ditemukan.',
      })
    }
    pastikan(validasiTerbitkanVersi(versi.status))

    // publishedAt dikosongkan; check constraint hanya mewajibkannya untuk status 'published'.
    await tx
      .update(formVersions)
      .set({ status: 'archived', publishedAt: null, updatedAt: now })
      .where(
        and(
          eq(formVersions.formId, versi.formId),
          eq(formVersions.status, 'published'),
        ),
      )

    await tx
      .update(formVersions)
      .set({ status: 'published', publishedAt: now, updatedAt: now })
      .where(eq(formVersions.id, formVersionId))

    return { formId: versi.formId, version: versi.version, publishedAt: now }
  })

  // Audit ditulis di luar transaksi agar rollback tidak meninggalkan jejak publish palsu.
  await catatAudit({
    userId: opts.actorId ?? null,
    aksi: 'publish',
    entitas: 'form_versions',
    entitasId: formVersionId,
    sesudah: {
      status: 'published',
      version: hasil.version,
      publishedAt: hasil.publishedAt.toISOString(),
    },
  })

  return hasil
}

async function cariVersiAsal(
  executor: Executor,
  formId: number,
  dariVersiId: string | undefined,
): Promise<string | null> {
  if (dariVersiId) {
    const asal = await executor
      .select({ formId: formVersions.formId })
      .from(formVersions)
      .where(eq(formVersions.id, dariVersiId))
      .limit(1)
    const baris = asal[0]
    if (!baris || baris.formId !== formId) {
      throw new KesalahanValidasi({
        ok: false,
        kode: 'VERSI_TIDAK_ADA',
        pesan: 'Versi asal tidak ditemukan atau bukan milik form ini.',
      })
    }
    return dariVersiId
  }

  const terbaru = await executor
    .select({ id: formVersions.id })
    .from(formVersions)
    .where(
      and(
        eq(formVersions.formId, formId),
        eq(formVersions.status, 'published'),
      ),
    )
    .orderBy(desc(formVersions.version))
    .limit(1)

  return terbaru[0]?.id ?? null
}

async function salinStruktur(
  executor: Executor,
  formVersionIdBaru: string,
  formVersionIdAsal: string,
  version: number,
): Promise<void> {
  const [asal] = await executor
    .select({ schema: formVersions.schema })
    .from(formVersions)
    .where(eq(formVersions.id, formVersionIdAsal))
    .limit(1)
  if (!asal) return

  const schemaAsal = parseFormDefinition(asal.schema)
  await executor
    .update(formVersions)
    .set({
      schema: { ...schemaAsal, version },
      updatedAt: new Date(),
    })
    .where(eq(formVersions.id, formVersionIdBaru))
}

// Nomor versi memakai max()+1 (bukan count) agar aman dari versi archived bernomor lebih tinggi.
// Teruskan opts.tx bila pemanggil sedang dalam transaksi agar insert versi melihat baris forms yang belum commit.
export async function buatDraftBerikutnya(
  formId: number,
  opts: { dariVersiId?: string; tx?: DbTx } = {},
): Promise<string> {
  const buat = async (executor: Executor): Promise<string> => {
    const versiAsalId = await cariVersiAsal(executor, formId, opts.dariVersiId)

    const [tertinggi] = await executor
      .select({ maks: sql<number>`coalesce(max(${formVersions.version}), 0)` })
      .from(formVersions)
      .where(eq(formVersions.formId, formId))

    const version = (tertinggi?.maks ?? 0) + 1
    const baris = await executor
      .insert(formVersions)
      .values({
        formId,
        version,
        status: 'draft',
        schema: { version, sections: [] },
      })
      .returning({ id: formVersions.id })

    const baru = baris[0]
    if (!baru) {
      throw new KesalahanValidasi({
        ok: false,
        kode: 'VERSI_TIDAK_ADA',
        pesan: 'Gagal membuat draft versi form.',
      })
    }

    if (versiAsalId) {
      await salinStruktur(executor, baru.id, versiAsalId, version)
    }

    return baru.id
  }

  return opts.tx ? await buat(opts.tx) : await db.transaction(buat)
}

export interface HasilHapusDraftVersi {
  jumlahSection: number
  jumlahField: number
  jumlahVersiSisa: number
}

export async function ringkasanHapusDraftVersiForm(
  formVersionId: string,
): Promise<RingkasanHapusDraft> {
  const [baris] = await db
    .select({
      jumlahSubmit: sql<number>`(
        select count(*)::int from ${surveys}
        where ${surveys.formVersionId} = ${formVersionId}
      )`,
      schema: formVersions.schema,
    })
    .from(formVersions)
    .where(eq(formVersions.id, formVersionId))
    .limit(1)

  if (!baris) {
    throw new KesalahanValidasi({
      ok: false,
      kode: 'VERSI_TIDAK_ADA',
      pesan: 'Form versi tidak ditemukan.',
    })
  }

  return { jumlahSubmit: baris.jumlahSubmit, ...hitungStruktur(baris.schema) }
}

export async function hapusDraftVersiForm(
  formVersionId: string,
  opts: { actorId?: string | null } = {},
): Promise<HasilHapusDraftVersi> {
  const hasil = await db.transaction(async (tx) => {
    // Kunci baris agar dua hapus paralel tidak lolos validasi bersamaan.
    await tx.execute(
      sql`select 1 from form_versions where id = ${formVersionId} for update`,
    )

    const [versi] = await tx
      .select({
        formId: formVersions.formId,
        version: formVersions.version,
        status: formVersions.status,
      })
      .from(formVersions)
      .innerJoin(forms, eq(forms.id, formVersions.formId))
      .where(eq(formVersions.id, formVersionId))
      .limit(1)

    if (!versi) {
      throw new KesalahanValidasi({
        ok: false,
        kode: 'VERSI_TIDAK_ADA',
        pesan: 'Form versi tidak ditemukan.',
      })
    }

    const [hitungVersi] = await tx
      .select({ total: count() })
      .from(formVersions)
      .where(eq(formVersions.formId, versi.formId))
    const jumlahVersi = hitungVersi?.total ?? 0

    const [ringkasan] = await tx
      .select({
        jumlahSubmit: sql<number>`(
          select count(*)::int from ${surveys}
          where ${surveys.formVersionId} = ${formVersionId}
        )`,
        schema: formVersions.schema,
      })
      .from(formVersions)
      .where(eq(formVersions.id, formVersionId))
      .limit(1)

    if (!ringkasan) {
      throw new KesalahanValidasi({
        ok: false,
        kode: 'VERSI_TIDAK_ADA',
        pesan: 'Form versi tidak ditemukan.',
      })
    }
    const angka = {
      jumlahSubmit: ringkasan.jumlahSubmit,
      ...hitungStruktur(ringkasan.schema),
    }

    pastikan(
      validasiHapusDraftVersi({
        status: versi.status,
        jumlahVersi,
        ringkasan: angka,
      }),
    )

    await tx.delete(formVersions).where(eq(formVersions.id, formVersionId))

    return {
      jumlahSection: angka.jumlahSection,
      jumlahField: angka.jumlahField,
      jumlahVersiSisa: jumlahVersi - 1,
    }
  })

  await catatAudit({
    userId: opts.actorId ?? null,
    aksi: 'delete',
    entitas: 'form_versions',
    entitasId: formVersionId,
    sesudah: {
      ...hasil,
      formVersionId,
    },
  })

  return hasil
}
