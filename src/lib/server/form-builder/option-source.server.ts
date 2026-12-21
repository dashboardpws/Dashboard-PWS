import { isNotNull } from 'drizzle-orm'
import { db } from '@/lib/server/db.server'
import { listPetugasOpsi } from '@/lib/server/petugas/user-registry.server'
import {
  fasilitasKesehatan,
  dataWargaTable,
  wilayahKerja,
} from '@/lib/schema/schema'
import { riwayatKsImport } from '@/lib/schema/data-import'
import {
  BATAS_NILAI_DISTINCT,
  cariSumber,
  nilaiEnum,
  SUMBER_CARI_WARGA,
  SUMBER_SUGGEST,
} from '@/lib/service/form-builder/sumber-opsi'

export interface OpsiDinamis {
  /** Untuk sumber `users`, berisi `users.id`. */
  value: string
  label: string
}

export interface HasilResolverOpsi {
  opsi: OpsiDinamis[]
  sumberTidakDikenali: boolean
  label: string | null
  saran: string[]
}

const KOSONG: HasilResolverOpsi = {
  opsi: [],
  sumberTidakDikenali: false,
  label: null,
  saran: [],
}

async function opsiPetugas(fasKesId: number | null): Promise<OpsiDinamis[]> {
  const petugas = await listPetugasOpsi(fasKesId)
  return petugas.map((p) => ({ value: p.id, label: `${p.nama} — ${p.fasKes}` }))
}

async function opsiFaskes(key: string): Promise<OpsiDinamis[]> {
  if (key === 'jenis') {
    const values = nilaiEnum('jenis') ?? []
    return values.map((v) => ({ value: v, label: v }))
  }

  const baris = await db
    .select({
      id: fasilitasKesehatan.id,
      nama: fasilitasKesehatan.nama,
      jenis: fasilitasKesehatan.fasKesType,
    })
    .from(fasilitasKesehatan)
    .orderBy(fasilitasKesehatan.nama)

  return baris.map((b) => ({
    value: String(b.id),
    label: `${b.nama} — ${b.jenis}`,
  }))
}

async function opsiWilayah(key: string): Promise<OpsiDinamis[]> {
  const kolom =
    key === 'kecamatan' ? wilayahKerja.kecamatan : wilayahKerja.kelurahan
  const baris = await db
    .selectDistinct({ nilai: kolom })
    .from(wilayahKerja)
    .orderBy(kolom)

  return baris.map((b) => ({ value: b.nilai, label: b.nilai }))
}

async function opsiWarga(key: string): Promise<OpsiDinamis[]> {
  if (key === 'jenis_jamban_saniter' || key === 'jenis_sumber_air_terlindung') {
    const kolom =
      key === 'jenis_jamban_saniter'
        ? riwayatKsImport.jenisJambanSaniter
        : riwayatKsImport.jenisSumberAirTerlindung

    const baris = await db
      .selectDistinct({ nilai: kolom })
      .from(riwayatKsImport)
      .where(isNotNull(kolom))
      .orderBy(kolom)

    return baris
      .map((b) => (b.nilai ?? '').trim())
      .filter((v) => v !== '')
      .map((v) => ({ value: v, label: v }))
  }

  const kolomWarga = {
    kelurahan: dataWargaTable.kelurahan,
    kecamatan: dataWargaTable.kecamatan,
    nama_art: dataWargaTable.nama_art,
    alamat: dataWargaTable.alamat,
  }[key]

  if (!kolomWarga) return []

  const baris = await db
    .selectDistinct({ nilai: kolomWarga })
    .from(dataWargaTable)
    .orderBy(kolomWarga)
    .limit(BATAS_NILAI_DISTINCT)

  return baris.map((b) => ({ value: b.nilai, label: b.nilai }))
}

function opsiSuggest(
  options: readonly { value: string; label: string; aktif: boolean }[],
): OpsiDinamis[] {
  return options
    .filter((option) => option.aktif)
    .map((option) => ({
      value: option.value,
      label: option.label || option.value,
    }))
}

export async function resolveOpsiDinamis(params: {
  optionSourceType: string | null | undefined
  optionSourceKey?: string | null
  fasKesId?: number | null
  fieldId?: string | null
  options?: readonly { value: string; label: string; aktif: boolean }[]
}): Promise<HasilResolverOpsi> {
  const { optionSourceType, optionSourceKey, fasKesId } = params
  if (!optionSourceType) return KOSONG

  const source = cariSumber(optionSourceType, optionSourceKey)
  if (!source) return { ...KOSONG, sumberTidakDikenali: true }

  let opsi: OpsiDinamis[]
  switch (optionSourceType) {
    case 'enum':
      opsi = (nilaiEnum(optionSourceKey ?? '') ?? []).map((v) => ({
        value: v,
        label: v,
      }))
      break
    case 'users':
      opsi = await opsiPetugas(fasKesId ?? null)
      break
    case 'faskes':
      opsi = await opsiFaskes(optionSourceKey ?? '')
      break
    case 'wilayah':
      opsi = await opsiWilayah(optionSourceKey ?? '')
      break
    case 'warga':
      opsi = await opsiWarga(optionSourceKey ?? '')
      break
    case SUMBER_SUGGEST:
      opsi = opsiSuggest(params.options ?? [])
      break
    case SUMBER_CARI_WARGA:
      // Jangan isi opsi dengan hasil pencarian: opsiSah() di form-runtime.server.ts akan
      // memperlakukannya sebagai daftar tertutup dan menolak teks yang diketik manual.
      opsi = []
      break
    default:
      return { ...KOSONG, sumberTidakDikenali: true }
  }

  const tanpaDaftar =
    optionSourceType === SUMBER_SUGGEST ||
    optionSourceType === SUMBER_CARI_WARGA

  return {
    opsi,
    sumberTidakDikenali: opsi.length === 0 && !tanpaDaftar,
    label: source.label,
    saran: optionSourceType === SUMBER_SUGGEST ? opsi.map((o) => o.label) : [],
  }
}
