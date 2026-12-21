import { asc, desc, eq, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/server/db.server'
import { forms, formVersions, surveys } from '@/lib/schema/schema'
import { KesalahanValidasi, buatDraftBerikutnya } from './form-version.server'
import { catatAudit } from './audit.server'
import type { RingkasanHapusForm } from '@/lib/service/form-builder/validasi'
import { validasiHapusForm } from '@/lib/service/form-builder/validasi'

const UNIQUE_VIOLATION = '23505'

function kodePostgres(err: unknown): string | null {
  if (typeof err !== 'object' || err === null) return null
  const kode = (err as { code?: unknown }).code
  return typeof kode === 'string' ? kode : null
}

export async function listFormBaru() {
  return await db
    .select({
      id: forms.id,
      nama: forms.nama,
      kode: forms.kode,
      deskripsi: forms.deskripsi,
      subjekWargaWajib: forms.subjekWargaWajib,
      aktif: forms.aktif,
      createdAt: forms.createdAt,
    })
    .from(forms)
    .orderBy(asc(forms.nama))
}

export async function daftarVersiForm(formId: number) {
  if (!Number.isInteger(formId) || formId < 1) {
    throw new KesalahanValidasi({
      ok: false,
      kode: 'VERSI_TIDAK_ADA',
      pesan: 'Form tidak valid.',
    })
  }

  return await db
    .select({
      id: formVersions.id,
      formId: formVersions.formId,
      version: formVersions.version,
      status: formVersions.status,
      publishedAt: formVersions.publishedAt,
    })
    .from(formVersions)
    .where(eq(formVersions.formId, formId))
    .orderBy(desc(formVersions.version))
}

export interface BuatFormBaruInput {
  nama: string
  deskripsi?: string | null
  actorId?: string | null
}

export interface HasilBuatFormBaru {
  formId: number
  formVersionId: string
}

export async function buatFormBaru(
  input: BuatFormBaruInput,
): Promise<HasilBuatFormBaru> {
  const { nama, deskripsi, actorId } = input
  const namaBersih = nama.trim()

  try {
    const hasil = await db.transaction(async (tx) => {
      const [baris] = await tx
        .insert(forms)
        .values({
          nama: namaBersih,
          kode: null,
          deskripsi: deskripsi ?? null,
          // False agar form buatan Form Builder tidak memaksa NIK warga dan tidak ikut terhitung di cakupan kunjungan.
          subjekWargaWajib: false,
          aktif: true,
        })
        .returning({ id: forms.id })

      if (!baris) {
        throw new KesalahanValidasi({
          ok: false,
          kode: 'VERSI_TIDAK_ADA',
          pesan: 'Gagal membuat form.',
        })
      }

      const formVersionId = await buatDraftBerikutnya(baris.id, { tx })
      return { formId: baris.id, formVersionId }
    })

    await catatAudit({
      userId: actorId ?? null,
      aksi: 'create',
      entitas: 'forms',
      entitasId: String(hasil.formId),
      sesudah: {
        nama: namaBersih,
        deskripsi: deskripsi ?? null,
        formVersionId: hasil.formVersionId,
      },
    })

    return hasil
  } catch (err) {
    if (kodePostgres(err) === UNIQUE_VIOLATION) {
      throw new KesalahanValidasi({
        ok: false,
        kode: 'NAMA_FORM_BENTARAK',
        pesan: `Form dengan nama "${namaBersih}" sudah ada. Pilih nama lain.`,
      })
    }
    throw err
  }
}

const ringkasanHapusRowSchema = z.object({
  jumlahVersi: z.coerce.number().int().nonnegative(),
  jumlahSubmit: z.coerce.number().int().nonnegative(),
  jumlahJawaban: z.coerce.number().int().nonnegative(),
  jumlahWarga: z.coerce.number().int().nonnegative(),
  tanggalTerakhir: z.string().nullable(),
})

export async function ringkasanHapusForm(
  formId: number,
): Promise<RingkasanHapusForm> {
  if (!Number.isInteger(formId) || formId < 1) {
    throw new KesalahanValidasi({
      ok: false,
      kode: 'VERSI_TIDAK_ADA',
      pesan: 'Form tidak valid.',
    })
  }

  const form = await db
    .select({ nama: forms.nama, kode: forms.kode })
    .from(forms)
    .where(eq(forms.id, formId))
    .limit(1)

  const baris = form[0]
  if (!baris) {
    throw new KesalahanValidasi({
      ok: false,
      kode: 'VERSI_TIDAK_ADA',
      pesan: 'Form tidak ditemukan.',
    })
  }
  if (baris.kode !== null) {
    throw new KesalahanValidasi({
      ok: false,
      kode: 'FORM_BAWAAN',
      pesan: 'Form bawaan sistem tidak bisa dihapus.',
    })
  }

  const [hasil] = await db.execute(sql`
    SELECT
      (SELECT COUNT(*)::int FROM form_versions fv WHERE fv."formId" = ${formId})          AS "jumlahVersi",
      (SELECT COUNT(*)::int FROM surveys s
        WHERE s."formVersionId" IN (SELECT id FROM form_versions fv2 WHERE fv2."formId" = ${formId})
      )                                                                                  AS "jumlahSubmit",
      (SELECT COUNT(*)::int FROM survey_entries e
        WHERE e."surveyId" IN (
          SELECT s2.id FROM surveys s2
          WHERE s2."formVersionId" IN (SELECT id FROM form_versions fv3 WHERE fv3."formId" = ${formId})
        )
      )                                                                                  AS "jumlahJawaban",
      (SELECT COUNT(DISTINCT s4."wargaNik")::int FROM surveys s4
        WHERE s4."wargaNik" IS NOT NULL
          AND s4."formVersionId" IN (SELECT id FROM form_versions fv5 WHERE fv5."formId" = ${formId})
      )                                                                                  AS "jumlahWarga",
      (SELECT to_char(MAX(s5."tanggal"), 'YYYY-MM-DD') FROM surveys s5
        WHERE s5."formVersionId" IN (SELECT id FROM form_versions fv6 WHERE fv6."formId" = ${formId})
      )                                                                                  AS "tanggalTerakhir"
  `)

  const angka = ringkasanHapusRowSchema.parse(hasil)

  return angka
}

export interface HasilHapusForm {
  jumlahVersi: number
  jumlahSubmit: number
  jumlahJawaban: number
  jumlahWarga: number
}

// Hapus surveys lebih dulu karena surveys.formVersionId tidak cascade saat forms dihapus.
export async function hapusForm(input: {
  formId: number
  hapusPermanent?: boolean
  konfirmasiNama?: string | null
  actorId?: string | null
}): Promise<HasilHapusForm> {
  const { formId, hapusPermanent, konfirmasiNama, actorId } = input

  const form = await db
    .select({ id: forms.id, kode: forms.kode, nama: forms.nama })
    .from(forms)
    .where(eq(forms.id, formId))
    .limit(1)

  if (!form[0]) {
    throw new KesalahanValidasi({
      ok: false,
      kode: 'VERSI_TIDAK_ADA',
      pesan: 'Form tidak ditemukan.',
    })
  }

  const ringkasan = await ringkasanHapusForm(formId)
  const validasi = validasiHapusForm({
    nama: form[0].nama,
    kode: form[0].kode,
    ringkasan,
    hapusPermanent,
    konfirmasiNama,
  })
  if (!validasi.ok) throw new KesalahanValidasi(validasi)

  const idsVersi = await db
    .select({ id: formVersions.id })
    .from(formVersions)
    .where(eq(formVersions.formId, formId))

  await db.transaction(async (tx) => {
    if (idsVersi.length > 0) {
      await tx.delete(surveys).where(
        inArray(
          surveys.formVersionId,
          idsVersi.map((v) => v.id),
        ),
      )
    }
    await tx.delete(forms).where(eq(forms.id, formId))
  })

  await catatAudit({
    userId: actorId ?? null,
    aksi: 'delete',
    entitas: 'forms',
    entitasId: String(formId),
    sebelum: { nama: form[0].nama, kode: form[0].kode, ...ringkasan },
    sesudah: { ...ringkasan, hapusPermanent: hapusPermanent === true },
  })

  return {
    jumlahVersi: ringkasan.jumlahVersi,
    jumlahSubmit: ringkasan.jumlahSubmit,
    jumlahJawaban: ringkasan.jumlahJawaban,
    jumlahWarga: ringkasan.jumlahWarga,
  }
}
