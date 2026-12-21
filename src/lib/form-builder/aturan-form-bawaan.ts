import { KODE_FORM_BAWAAN } from '@/lib/constants'
import { SASARAN_KEYS } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-form'
import { PEMBATAS_NAMA_FIELD } from '@/lib/kunjungan-rumah/template/template-from-rows'
import type {
  HasilValidasi,
  TipeField,
} from '@/lib/service/form-builder/validasi'

// 'hasil' hanya wadah widget hasil/TTD tanpa field isian di schema.
const SECTION_PLAIN = [
  'keluargaInfo',
  'anggota',
  'sanitasi',
  'masalah',
  'hasil',
] as const

export const SECTION_PENYIMPANAN = 'penyimpanan'

export const FIELD_RECORD_LEGACY = 'record_legacy'

export const SECTION_TERLINDUNGI: ReadonlySet<string> = new Set<string>([
  ...SECTION_PLAIN,
  SECTION_PENYIMPANAN,
  ...SASARAN_KEYS,
])

export const BUCKET_SASARAN: ReadonlySet<string> = new Set([
  'identitas',
  'kolom',
  'bools',
  'baha',
])

// Harus selaras dengan KunjunganRumahFieldKind & cabang FieldCell; group dikecualikan untuk record_legacy.
export const TIPE_KADER: ReadonlySet<string> = new Set([
  'text',
  'number',
  'date',
  'select',
  'checkbox',
])

export interface SectionBawaan {
  id: string | null
  nama: string
  sectionKind?: string | null
}

export interface FieldBawaan {
  id: string | null
  sectionId: string | null
  nama: string
  tipe: TipeField
  bucket?: string | null
  optionSourceType: string | null
  optionSourceKey: string | null
}

export interface DraftBawaan {
  sections: SectionBawaan[]
  fields: FieldBawaan[]
  sectionsLama: { id: string; nama: string }[]
  fieldsLama: {
    id: string
    sectionId: string
    nama: string
    tipe: TipeField
    bucket?: string | null
  }[]
}

export function namaTanpaPrefix(nama: string): string {
  const found = nama.indexOf(PEMBATAS_NAMA_FIELD)
  return found === -1 ? nama : nama.slice(found + PEMBATAS_NAMA_FIELD.length)
}

export function namaDenganPrefix(sectionNama: string, nama: string): string {
  return `${sectionNama}${PEMBATAS_NAMA_FIELD}${nama}`
}

export function pesanBucketWajibSasaran(): string {
  return `WAJIB. Field di section sasaran harus punya bucket layout (${[...BUCKET_SASARAN].join(', ')}); field tanpa bucket membuat form kader gagal dimuat.`
}

function gagal(pesan: string): HasilValidasi {
  return { ok: false, kode: 'STRUKTUR_BAWAAN_DIKUNCI', pesan }
}

function validasiKunjunganRumah({
  sections,
  fields,
  sectionsLama,
  fieldsLama,
}: DraftBawaan): HasilValidasi {
  const namaSectionBaru = new Map<string, string>()
  for (const s of sections) {
    const nama = s.nama.trim()
    const lama = s.id ? sectionsLama.find((x) => x.id === s.id) : undefined
    if (!nama) {
      return gagal('Nama section wajib diisi.')
    }
    if (
      !lama &&
      (SECTION_TERLINDUNGI.has(nama) || s.sectionKind !== 'form_generik')
    ) {
      return gagal(`Section baru "${nama}" hanya boleh bertipe form_generik.`)
    }
    if (namaSectionBaru.has(nama)) {
      return gagal(`Section "${nama}" muncul lebih dari sekali.`)
    }
    namaSectionBaru.set(nama, s.id ?? '')

    if (lama && lama.nama !== nama) {
      // Rename section generik ikut ditolak karena nama section adalah prefix kunci data tersimpan.
      return gagal(
        `Section "${lama.nama}" tidak bisa diubah nama menjadi "${nama}". Nama section form kunjungan rumah dipetakan ke form kader secara langsung.`,
      )
    }
  }

  for (const lama of sectionsLama) {
    if (!SECTION_TERLINDUNGI.has(lama.nama)) continue
    const masihAda = sections.some((s) => s.id === lama.id)
    if (!masihAda) {
      return gagal(
        `Section "${lama.nama}" tidak bisa dihapus. Form kader membacanya berdasarkan nama section ini.`,
      )
    }
  }

  const fieldsLamaById = new Map(fieldsLama.map((f) => [f.id, f]))
  const sectionIdKeNama = new Map<string, string>()
  for (const s of sections) sectionIdKeNama.set(s.id ?? '', s.nama)

  for (const f of fields) {
    const label = namaTanpaPrefix(f.nama.trim())
    const sectionNama = sectionIdKeNama.get(f.sectionId ?? '') ?? null
    const bucket = f.bucket ?? null

    // Cek immutability lebih dulu agar pemindahan section tidak memicu pesan "bucket tidak sah".
    if (f.id) {
      const lama = fieldsLamaById.get(f.id)
      if (lama) {
        if (namaTanpaPrefix(lama.nama) !== label) {
          return gagal(
            `Nama field "${lama.nama}" tidak bisa diubah menjadi "${label}". Nama field adalah kunci data isian yang sudah tersimpan.`,
          )
        }
        if (lama.sectionId !== f.sectionId) {
          return gagal(
            `Field "${label}" tidak bisa dipindahkan ke section lain.`,
          )
        }
        if ((lama.bucket ?? null) !== bucket) {
          return gagal(`Bucket field "${label}" tidak bisa diubah.`)
        }
        if (lama.tipe !== f.tipe) {
          return gagal(
            `Tipe field "${label}" (${lama.tipe}) tidak bisa diubah menjadi "${f.tipe}". Perubahan tipe field lama dilarang untuk menjaga integritas data histori.`,
          )
        }
      }
    }

    if (f.tipe === 'group') {
      const adalahRecordLegacy = label === FIELD_RECORD_LEGACY
      if (!adalahRecordLegacy) {
        return gagal(
          `Field "${label}" bertipe group. Form kunjungan rumah hanya boleh punya satu field group, yaitu penyimpan data kunjungan.`,
        )
      }
    } else if (!TIPE_KADER.has(f.tipe)) {
      return gagal(
        `Field "${label}" bertipe "${f.tipe}". Form kunjungan rumah hanya bisa diisi dengan tipe: ${[...TIPE_KADER].join(', ')}.`,
      )
    }

    if (f.optionSourceType !== null || f.optionSourceKey !== null) {
      return gagal(
        `Field "${label}" tidak boleh memakai sumber pilihan dari data. Pilihan form kunjungan rumah ditulis manual.`,
      )
    }

    const diSasaran =
      sectionNama !== null &&
      (SASARAN_KEYS as readonly string[]).includes(sectionNama)
    if (diSasaran) {
      if (!bucket || !BUCKET_SASARAN.has(bucket)) {
        return gagal(pesanBucketWajibSasaran())
      }
    } else if (bucket !== null && sectionNama !== null) {
      return gagal(
        `Field "${label}" di section "${sectionNama}" tidak boleh punya bucket layout.`,
      )
    }
  }

  const recordLegacyLama = fieldsLama.filter(
    (f) => namaTanpaPrefix(f.nama) === FIELD_RECORD_LEGACY,
  )
  const recordLegacyBaru = fields.filter(
    (f) => namaTanpaPrefix(f.nama.trim()) === FIELD_RECORD_LEGACY,
  )
  if (recordLegacyLama.length > 0 && recordLegacyBaru.length === 0) {
    return gagal(
      `Field "${SECTION_PENYIMPANAN}${PEMBATAS_NAMA_FIELD}${FIELD_RECORD_LEGACY}" tidak bisa dihapus. Field ini tempat seluruh data kunjungan rumah disimpan.`,
    )
  }

  return { ok: true }
}

export interface KunciEditor {
  namaSection: boolean
  tambahSection: boolean
  sectionTidakBolehDihapus: (nama: string) => boolean
  sectionAturanDidukung: ReadonlySet<string> | null
  catatanAturan?: string
  optionSource: boolean
  tipe: ReadonlySet<string> | null
  namaFieldTidakBolehDihapus: (nama: string) => boolean
}

const BEBAS_BUTUH_DIEDIT: KunciEditor = {
  namaSection: false,
  tambahSection: false,
  sectionTidakBolehDihapus: () => false,
  sectionAturanDidukung: null,
  optionSource: false,
  tipe: null,
  namaFieldTidakBolehDihapus: () => false,
}

const SECTION_ATURAN_KR: ReadonlySet<string> = new Set([
  'keluargaInfo',
  'sanitasi',
])

const KUNCI_KUNJUNGAN_RUMAH: KunciEditor = {
  namaSection: true,
  tambahSection: false,
  sectionTidakBolehDihapus: (nama) => SECTION_TERLINDUNGI.has(nama),
  sectionAturanDidukung: SECTION_ATURAN_KR,
  catatanAturan:
    'Form KR saat ini menjalankan rule untuk field tunggal Data Keluarga dan Sanitasi. Field anggota dan sasaran yang berulang belum mendukung rule per baris.',
  optionSource: true,
  tipe: TIPE_KADER,
  namaFieldTidakBolehDihapus: (nama) =>
    namaTanpaPrefix(nama) === FIELD_RECORD_LEGACY,
}

export interface AturanFormBawaan {
  validasiDraft: (draft: DraftBawaan) => HasilValidasi
  kunciEditor: KunciEditor
}

const ATURAN_BAWAAN: Record<string, AturanFormBawaan> = {
  [KODE_FORM_BAWAAN.kunjunganRumah]: {
    validasiDraft: validasiKunjunganRumah,
    kunciEditor: KUNCI_KUNJUNGAN_RUMAH,
  },
}

const ATURAN_BEBAS: AturanFormBawaan = {
  validasiDraft: () => ({ ok: true }),
  kunciEditor: BEBAS_BUTUH_DIEDIT,
}

export function aturanForm(formKode: string | null): AturanFormBawaan {
  if (formKode === null) return ATURAN_BEBAS
  return ATURAN_BAWAAN[formKode] ?? ATURAN_BEBAS
}
