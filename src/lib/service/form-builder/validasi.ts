import { isValidNik } from '@/lib/utils'
import { MAX_FOTO, PATH_FOTO_FORM } from '@/lib/constants'
import { cariSumber, opsiEnum, SUMBER_CARI_WARGA } from './sumber-opsi'
import type { GroupColumnDefinition } from '@/lib/form-builder/group-columns'

export type KodeValidasi =
  | 'OPSI_KOSONG'
  | 'OPSI_TIDAK_VALID'
  | 'VERSI_BUKAN_DRAFT'
  | 'VERSI_SUDAH_TERBIT'
  | 'VERSI_TIDAK_ADA'
  | 'SURVEI_TIDAK_ADA'
  | 'FIELD_TIDAK_ADA'
  | 'ATURAN_AUTOFILL_DUPLIKAT'
  | 'FIELD_TERPAKAI'
  | 'NILAI_TIDAK_COCOK'
  | 'NIK_TIDAK_VALID'
  | 'GROUP_BARIS_SISIP'
  | 'GROUP_BARIS_TERLALU_BANYAK'
  | 'GROUP_NILAI_SISIP'
  | 'NAMA_FIELD_BENTARAK'
  | 'NAMA_FIELD_TIDAK_VALID'
  | 'KOLOM_GROUP_KOSONG'
  | 'OPSI_FIELD_KOSONG'
  | 'SUMBER_OPSI_TIDAK_DIKENAL'
  | 'SUMBER_OPSI_TIPE_SALAH'
  | 'NAMA_FORM_BENTARAK'
  | 'FORM_BAWAAN'
  | 'STRUKTUR_BAWAAN_DIKUNCI'
  | 'FORM_PUNYA_ISIAN'
  | 'KONFIRMASI_NAMA_SALAH'
  | 'VERSI_HANYA_SATU'

export type HasilValidasi =
  { ok: true } | { ok: false; kode: KodeValidasi; pesan: string }

const lolos: HasilValidasi = { ok: true }

function gagal(kode: KodeValidasi, pesan: string): HasilValidasi {
  return { ok: false, kode, pesan }
}

export type TipeField =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'time'
  | 'image'
  | 'file'
  | 'group'

// Disalin dari enum form_field_type agar pg-core tidak masuk bundle klien; jaga tetap sinkron.
export const SEMUA_TIPE_FIELD: readonly TipeField[] = [
  'text',
  'textarea',
  'number',
  'select',
  'radio',
  'checkbox',
  'date',
  'time',
  'image',
  'file',
  'group',
]

export const TIPE_BUTUH_OPSI: readonly TipeField[] = [
  'select',
  'radio',
  'checkbox',
]

// Batas baris JSONB survey_entries.value tidak bisa lewat CHECK DB; dijaga di backend.
export const MAX_BARIS_GROUP = 500

type NilaiGroup = string | number | boolean | null

function selGroupValid(nilai: unknown): nilai is NilaiGroup {
  return (
    typeof nilai === 'string' ||
    typeof nilai === 'number' ||
    typeof nilai === 'boolean' ||
    nilai === null
  )
}

function nilaiOpsiKolomGroup(
  column: GroupColumnDefinition,
): Set<string> | null {
  if (column.optionSourceType) {
    if (column.optionSourceType === 'enum' && column.optionSourceKey) {
      const daftar = opsiEnum(column.optionSourceKey) ?? []
      return new Set(daftar.flatMap((o) => [o.value, o.label]))
    }
    // Sumber server (table/ref/suggest) divalidasi fleksibel seperti field mandiri tanpa daftar tetap.
    return null
  }
  const nilai = new Set<string>()
  for (const item of column.optionItems ?? []) {
    if (item.aktif !== false && item.value.trim()) {
      nilai.add(item.value.trim())
      if (item.label.trim()) nilai.add(item.label.trim())
    }
  }
  for (const opt of column.options) {
    if (opt.trim()) nilai.add(opt.trim())
  }
  return nilai
}

export function validasiNilaiGroup(params: {
  value: unknown
  maxBaris?: number
  columns?: readonly GroupColumnDefinition[]
}): HasilValidasi {
  const { value, maxBaris = MAX_BARIS_GROUP, columns } = params

  if (!Array.isArray(value)) {
    return gagal('GROUP_BARIS_SISIP', 'Field group harus diisi daftar baris.')
  }
  if (value.length > maxBaris) {
    return gagal(
      'GROUP_BARIS_TERLALU_BANYAK',
      `Field group maksimal ${maxBaris} baris, terkirim ${value.length}.`,
    )
  }

  const kolomCheckboxByKey = new Set(
    (columns ?? []).filter((c) => c.type === 'checkbox').map((c) => c.key),
  )

  for (const [i, baris] of value.entries()) {
    if (typeof baris !== 'object' || baris === null || Array.isArray(baris)) {
      return gagal(
        'GROUP_NILAI_SISIP',
        `Baris ${i + 1} pada field group harus berupa objek, bukan ${Array.isArray(baris) ? 'daftar' : typeof baris}.`,
      )
    }
    for (const [kolom, isi] of Object.entries(
      baris as Record<string, unknown>,
    )) {
      const bolehArrayCheckbox =
        kolomCheckboxByKey.has(kolom) &&
        Array.isArray(isi) &&
        isi.every((v) => typeof v === 'string')
      if (!selGroupValid(isi) && !bolehArrayCheckbox) {
        return gagal(
          'GROUP_NILAI_SISIP',
          `Nilai kolom "${kolom}" pada baris ${i + 1} harus teks, angka, atau boolean.`,
        )
      }
    }
    if (columns) {
      const record = baris as Record<string, unknown>
      for (const column of columns) {
        const cell = record[column.key]
        if (cell === null || cell === undefined || cell === '') continue
        let valid = false
        switch (column.type) {
          case 'text':
          case 'textarea':
          case 'date':
          case 'time':
            valid = typeof cell === 'string'
            break
          case 'number':
            valid = typeof cell === 'number' && Number.isFinite(cell)
            break
          case 'checkbox': {
            if (typeof cell === 'boolean') {
              valid = true
              break
            }
            if (
              Array.isArray(cell) &&
              cell.every((v) => typeof v === 'string')
            ) {
              const boleh = nilaiOpsiKolomGroup(column)
              valid = boleh === null || cell.every((v) => boleh.has(v))
            }
            break
          }
          case 'select':
          case 'radio': {
            if (typeof cell === 'string') {
              const boleh = nilaiOpsiKolomGroup(column)
              valid = boleh === null || boleh.has(cell)
            }
            break
          }
        }
        if (!valid) {
          return gagal(
            'NILAI_TIDAK_COCOK',
            `Nilai kolom "${column.label}" pada baris ${i + 1} tidak sesuai tipenya.`,
          )
        }
      }
    }
  }

  return lolos
}

export interface OpsiField {
  value: string
  aktif?: boolean
}

export function validasiOpsiField(params: {
  tipe: TipeField
  opsi: Pick<OpsiField, 'value' | 'aktif'>[]
  sumberOpsiDinamis?: string | null
}): HasilValidasi {
  const { tipe, opsi, sumberOpsiDinamis } = params
  if (!TIPE_BUTUH_OPSI.includes(tipe)) return lolos
  if (sumberOpsiDinamis) return lolos

  const aktif = opsi.filter((o) => o.aktif !== false)
  if (aktif.length === 0) {
    return gagal(
      'OPSI_KOSONG',
      `Field bertipe ${tipe} wajib punya minimal satu opsi jawaban.`,
    )
  }

  const nilai = aktif.map((o) => o.value.trim())
  if (nilai.some((v) => v === '')) {
    return gagal('OPSI_KOSONG', 'Nilai opsi tidak boleh kosong.')
  }
  if (new Set(nilai).size !== nilai.length) {
    return gagal('OPSI_KOSONG', 'Ada opsi jawaban dengan nilai yang sama.')
  }
  return lolos
}

export interface FieldDefinisi {
  nama: string
  label?: string | null
  tipe: TipeField
  optionSourceType?: string | null
  optionSourceKey?: string | null
  jumlahKolom?: number | null
  groupColumns?: readonly GroupColumnDefinition[]
  opsi?: readonly Pick<OpsiField, 'value' | 'aktif'>[]
  hapus?: boolean
  /** Field bawaan (nama camelCase KR, checkbox tanpa opsi, group tanpa kolom) hanya dicek label dan keunikan nama. */
  fieldBawaan?: boolean
}

export function validasiSumberOpsi(params: {
  tipe: TipeField
  opsi: readonly Pick<OpsiField, 'value'>[]
  optionSourceType?: string | null
  optionSourceKey?: string | null
}): HasilValidasi {
  const { tipe, opsi, optionSourceType } = params
  if (!optionSourceType) return lolos

  const source = cariSumber(optionSourceType, params.optionSourceKey ?? null)
  if (!source) {
    return gagal(
      'SUMBER_OPSI_TIDAK_DIKENAL',
      `Sumber pilihan "${optionSourceType}" tidak dikenali. Pilih salah satu sumber yang tersedia di pengaturan field.`,
    )
  }

  if (optionSourceType === SUMBER_CARI_WARGA) {
    if (!source.tipeField?.includes(tipe)) {
      return gagal(
        'SUMBER_OPSI_TIPE_SALAH',
        `Pencarian warga hanya bisa dipakai pada field ${source.tipeField?.join(', ') ?? 'teks'}.`,
      )
    }
    if (opsi.some((o) => o.value.trim() !== '')) {
      return gagal(
        'SUMBER_OPSI_TIDAK_DIKENAL',
        `Field ini memakai "${source.label}", jadi pilihan jawaban manual harus dikosongkan.`,
      )
    }
    return lolos
  }

  if (
    !TIPE_BUTUH_OPSI.includes(tipe) ||
    (source.tipeField && !source.tipeField.includes(tipe))
  ) {
    const tipeCocok =
      source.tipeField?.join(', ') ?? 'select, radio, atau checkbox'
    return gagal(
      'SUMBER_OPSI_TIPE_SALAH',
      `Sumber pilihan "${source.label}" hanya bisa dipakai pada field ${tipeCocok}. Field ini bertipe ${tipe}.`,
    )
  }

  if (opsi.some((o) => o.value.trim() !== '')) {
    return gagal(
      'SUMBER_OPSI_TIDAK_DIKENAL',
      `Field ini memakai sumber "${source.label}", jadi pilihan jawaban manual harus dikosongkan.`,
    )
  }

  return lolos
}

const POLA_NAMA_FIELD = /^[a-zA-Z0-9_]{1,100}$/
const PANJANG_LABEL_FIELD = 255

/** Turunkan key/kode teknis camelCase dari label saat admin mengosongkan kolom key/kode teknis. */
export function keCamelCase(teks: string): string {
  const kata = teks
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
  if (kata.length === 0) return ''
  return kata
    .map((bagian, index) => {
      const kecil = bagian.toLowerCase()
      return index === 0
        ? kecil
        : kecil.charAt(0).toUpperCase() + kecil.slice(1)
    })
    .join('')
    .slice(0, 100)
}

function validasiLabelField(label: string | null | undefined): HasilValidasi {
  const labelBersih = (label ?? '').trim()
  if (labelBersih === '') {
    return gagal('NAMA_FIELD_TIDAK_VALID', 'Teks pertanyaan field wajib diisi.')
  }
  if (labelBersih.length > PANJANG_LABEL_FIELD) {
    return gagal(
      'NAMA_FIELD_TIDAK_VALID',
      `Teks pertanyaan field maksimal ${PANJANG_LABEL_FIELD} karakter.`,
    )
  }
  return lolos
}

export function validasiNamaField(params: {
  nama: string
  label?: string | null
}): HasilValidasi {
  const namaBersih = params.nama.trim()
  if (!POLA_NAMA_FIELD.test(namaBersih)) {
    return gagal(
      'NAMA_FIELD_TIDAK_VALID',
      'Nama field hanya boleh huruf, angka, dan garis bawah, maksimal 100 karakter.',
    )
  }

  return validasiLabelField(params.label)
}

export function validasiFieldPenuh(params: {
  fields: readonly FieldDefinisi[]
  normalisasiNama?: (nama: string) => string
}): HasilValidasi {
  const namaPemakai = new Map<string, number>()

  for (const [i, field] of params.fields.entries()) {
    if (field.hapus === true) continue

    const posisi = `Field ke-${i + 1}`
    const namaDicek = params.normalisasiNama
      ? params.normalisasiNama(field.nama)
      : field.nama
    if (field.fieldBawaan) {
      const label = validasiLabelField(field.label)
      if (!label.ok) {
        return gagal(label.kode, `${posisi}: ${label.pesan}`)
      }
    } else {
      const nama = validasiNamaField({ nama: namaDicek, label: field.label })
      if (!nama.ok) {
        return gagal(nama.kode, `${posisi}: ${nama.pesan}`)
      }
    }

    const namaBersih = namaDicek.trim()
    const sudah = namaPemakai.get(namaBersih)
    if (sudah !== undefined) {
      return gagal(
        'NAMA_FIELD_BENTARAK',
        `${posisi} memakai nama "${namaBersih}" yang sudah dipakai field ke-${sudah}.`,
      )
    }
    namaPemakai.set(namaBersih, i + 1)

    if (field.fieldBawaan) continue

    if (field.tipe === 'group') {
      const jumlah = field.jumlahKolom
      if (
        jumlah === null ||
        jumlah === undefined ||
        !Number.isInteger(jumlah) ||
        jumlah < 1
      ) {
        return gagal(
          'KOLOM_GROUP_KOSONG',
          `${posisi} bertipe group wajib punya jumlah kolom minimal satu.`,
        )
      }
      const kolom = field.groupColumns ?? []
      if (kolom.length !== jumlah) {
        return gagal(
          'KOLOM_GROUP_KOSONG',
          `${posisi} harus punya pengaturan untuk setiap kolom grup.`,
        )
      }
      const kunciKolom = new Set<string>()
      for (const [index, item] of kolom.entries()) {
        if (!item.key.trim() || !item.label.trim()) {
          return gagal(
            'KOLOM_GROUP_KOSONG',
            `${posisi}, kolom ${index + 1}: nama kolom wajib diisi.`,
          )
        }
        if (kunciKolom.has(item.key)) {
          return gagal(
            'KOLOM_GROUP_KOSONG',
            `${posisi} memiliki kunci kolom grup yang duplikat.`,
          )
        }
        kunciKolom.add(item.key)
        if (
          (item.type === 'select' || item.type === 'radio') &&
          !item.optionSourceType
        ) {
          const options = item.optionItems
            ? item.optionItems
                .filter((o) => o.aktif !== false)
                .map((o) => o.value.trim())
            : item.options.map((option) => option.trim())
          if (options.length === 0 || options.some((option) => !option)) {
            return gagal(
              'OPSI_KOSONG',
              `${posisi}, kolom "${item.label}": tambahkan minimal satu opsi.`,
            )
          }
          if (new Set(options).size !== options.length) {
            return gagal(
              'OPSI_KOSONG',
              `${posisi}, kolom "${item.label}": opsi jawaban tidak boleh duplikat.`,
            )
          }
        }
        if (item.optionSourceType) {
          const opsiSumber = item.optionItems
            ? item.optionItems.map((o) => ({ value: o.value }))
            : item.options.map((value) => ({ value }))
          const sumberKolom = validasiSumberOpsi({
            tipe: item.type,
            opsi: opsiSumber,
            optionSourceType: item.optionSourceType,
            optionSourceKey: item.optionSourceKey ?? null,
          })
          if (!sumberKolom.ok) return sumberKolom
        }
      }
    } else if (field.jumlahKolom !== null && field.jumlahKolom !== undefined) {
      return gagal(
        'KOLOM_GROUP_KOSONG',
        `${posisi} bukan group, jadi jumlah kolom harus dikosongkan.`,
      )
    }

    const sumberOpsi = validasiSumberOpsi({
      tipe: field.tipe,
      opsi: [...(field.opsi ?? [])],
      optionSourceType: field.optionSourceType ?? null,
      optionSourceKey: field.optionSourceKey ?? null,
    })
    if (!sumberOpsi.ok) {
      return gagal(sumberOpsi.kode, `${posisi}: ${sumberOpsi.pesan}`)
    }

    if (TIPE_BUTUH_OPSI.includes(field.tipe)) {
      const opsi = validasiOpsiField({
        tipe: field.tipe,
        opsi: [...(field.opsi ?? [])],
        sumberOpsiDinamis: field.optionSourceType,
      })
      if (!opsi.ok) {
        return gagal('OPSI_FIELD_KOSONG', `${posisi}: ${opsi.pesan}`)
      }
    }
  }

  return lolos
}

export function validasiNilaiOpsiTerpilih(params: {
  tipe: TipeField
  nilai: unknown
  opsi: Pick<OpsiField, 'value' | 'aktif'>[]
}): HasilValidasi {
  const { tipe, nilai, opsi } = params
  if (!TIPE_BUTUH_OPSI.includes(tipe)) return lolos

  const boleh = new Set(
    opsi
      .filter((o) => o.aktif !== false)
      .map((o) => o.value.trim())
      .filter((v) => v !== ''),
  )

  const kirim = Array.isArray(nilai) ? nilai : [nilai]
  if (kirim.length === 0) return lolos

  for (const v of kirim) {
    if (typeof v !== 'string' || !boleh.has(v.trim())) {
      return gagal(
        'OPSI_TIDAK_VALID',
        'Pilihan jawaban tidak ada di daftar yang tersedia.',
      )
    }
  }
  return lolos
}

export function validasiEdisiVersi(status: string | null): HasilValidasi {
  if (status === null) {
    return gagal('VERSI_TIDAK_ADA', 'Form versi tidak ditemukan.')
  }
  if (status === 'published') {
    return gagal(
      'VERSI_SUDAH_TERBIT',
      'Versi ini sudah diterbitkan dan tidak bisa diedit. Buat versi baru untuk mengubah struktur form.',
    )
  }
  if (status === 'archived') {
    return gagal(
      'VERSI_BUKAN_DRAFT',
      'Versi ini sudah diarsipkan dan tidak bisa diedit.',
    )
  }
  if (status !== 'draft') {
    return gagal('VERSI_BUKAN_DRAFT', `Status versi tidak dikenal: ${status}.`)
  }
  return lolos
}

export function validasiTerbitkanVersi(status: string | null): HasilValidasi {
  if (status === null) {
    return gagal('VERSI_TIDAK_ADA', 'Form versi tidak ditemukan.')
  }
  if (status === 'published') {
    return gagal('VERSI_SUDAH_TERBIT', 'Versi ini sudah diterbitkan.')
  }
  if (status !== 'draft') {
    return gagal(
      'VERSI_BUKAN_DRAFT',
      'Hanya versi berstatus draft yang bisa diterbitkan.',
    )
  }
  return lolos
}

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/
const POLA_WAKTU = /^([01]\d|2[0-3]):[0-5]\d$/

function tanggalNyata(nilai: string): boolean {
  if (!POLA_TANGGAL.test(nilai)) return false
  const bagian = nilai.split('-').map(Number)
  const y = bagian[0]
  const m = bagian[1]
  const d = bagian[2]
  if (y === undefined || m === undefined || d === undefined) return false
  const dt = new Date(Date.UTC(y, m - 1, d))
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  )
}

// opsi: undefined melewati cek keanggotaan; opsi: [] tetap menolak semua jawaban.
// Tipe 'file' belum didukung dan ditolak di lapisan simpan.
export function validasiNilaiField(params: {
  tipe: TipeField
  value: unknown
  opsi?: readonly Pick<OpsiField, 'value' | 'aktif'>[]
  groupColumns?: readonly GroupColumnDefinition[]
}): HasilValidasi {
  const { tipe, value, opsi, groupColumns } = params

  if (value === null || value === undefined || value === '') return lolos

  const opsiDiberikan = opsi !== undefined
  const nilaiAktif =
    opsi?.filter((o) => o.aktif !== false).map((o) => o.value) ?? []

  switch (tipe) {
    case 'text':
    case 'textarea':
      if (typeof value !== 'string') {
        return gagal('NILAI_TIDAK_COCOK', `Field ${tipe} harus diisi teks.`)
      }
      return lolos

    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return gagal('NILAI_TIDAK_COCOK', 'Field number harus diisi angka.')
      }
      return lolos

    case 'date':
      if (typeof value !== 'string' || !tanggalNyata(value)) {
        return gagal(
          'NILAI_TIDAK_COCOK',
          'Field date harus diisi tanggal YYYY-MM-DD yang sah.',
        )
      }
      return lolos

    case 'time':
      if (typeof value !== 'string' || !POLA_WAKTU.test(value)) {
        return gagal(
          'NILAI_TIDAK_COCOK',
          'Field time harus diisi waktu HH:MM (24 jam).',
        )
      }
      return lolos

    case 'select':
    case 'radio': {
      if (typeof value !== 'string') {
        return gagal(
          'NILAI_TIDAK_COCOK',
          `Field ${tipe} harus diisi satu nilai teks.`,
        )
      }
      if (opsiDiberikan && !nilaiAktif.includes(value)) {
        return gagal(
          'NILAI_TIDAK_COCOK',
          'Jawaban tidak ada di daftar opsi field ini.',
        )
      }
      return lolos
    }

    case 'checkbox': {
      if (!Array.isArray(value)) {
        return gagal(
          'NILAI_TIDAK_COCOK',
          'Field checkbox harus diisi daftar pilihan.',
        )
      }
      if (!value.every((v) => typeof v === 'string')) {
        return gagal(
          'NILAI_TIDAK_COCOK',
          'Field checkbox harus diisi daftar teks.',
        )
      }
      if (opsiDiberikan) {
        const diLuar = value.filter((v) => !nilaiAktif.includes(v))
        if (diLuar.length > 0) {
          return gagal(
            'NILAI_TIDAK_COCOK',
            `Jawaban di luar opsi field ini: ${diLuar.join(', ')}.`,
          )
        }
      }
      return lolos
    }

    case 'image': {
      if (!Array.isArray(value)) {
        return gagal(
          'NILAI_TIDAK_COCOK',
          'Field image harus berisi daftar foto.',
        )
      }
      if (value.length > MAX_FOTO) {
        return gagal(
          'NILAI_TIDAK_COCOK',
          `Field image maksimal ${MAX_FOTO} foto.`,
        )
      }
      const buruk = value.some((foto) => {
        if (!foto || typeof foto !== 'object' || Array.isArray(foto))
          return true
        const f = foto as Record<string, unknown>
        return (
          typeof f.path !== 'string' ||
          !PATH_FOTO_FORM.test(f.path) ||
          (f.name !== undefined &&
            (typeof f.name !== 'string' || f.name.length > 200))
        )
      })
      if (buruk) {
        return gagal(
          'NILAI_TIDAK_COCOK',
          'Field image hanya menerima foto yang sudah diunggah.',
        )
      }
      return lolos
    }

    case 'file':
      return lolos

    case 'group':
      return validasiNilaiGroup({ value, columns: groupColumns })
  }
}

export function validasiNik(nik: string): HasilValidasi {
  if (!isValidNik(nik)) {
    return gagal('NIK_TIDAK_VALID', 'NIK harus 16 digit angka.')
  }
  return lolos
}

export interface RingkasanHapusDraft {
  jumlahSubmit: number
  jumlahField: number
  jumlahSection: number
}

export function validasiHapusDraftVersi(params: {
  status: string | null
  jumlahVersi: number
  ringkasan: RingkasanHapusDraft
}): HasilValidasi {
  const { status, jumlahVersi, ringkasan } = params

  if (status === null) {
    return gagal('VERSI_TIDAK_ADA', 'Form versi tidak ditemukan.')
  }
  if (status !== 'draft' && status !== 'archived') {
    return gagal(
      'VERSI_BUKAN_DRAFT',
      'Hanya versi draft atau arsip yang bisa dihapus.',
    )
  }

  if (ringkasan.jumlahSubmit > 0) {
    return gagal(
      'FORM_PUNYA_ISIAN',
      `Versi ini sudah punya ${ringkasan.jumlahSubmit} isian, jadi tidak bisa dihapus.`,
    )
  }

  if (jumlahVersi <= 1) {
    return gagal(
      'VERSI_HANYA_SATU',
      'Versi ini satu-satunya versi form. Buat draft baru sebelum menghapus versi ini.',
    )
  }

  return lolos
}

export interface RingkasanHapusForm {
  jumlahVersi: number
  jumlahSubmit: number
  jumlahJawaban: number
  jumlahWarga: number
  tanggalTerakhir: string | null
}

export function validasiHapusForm(params: {
  nama: string
  kode: string | null | undefined
  ringkasan: RingkasanHapusForm
  hapusPermanent?: boolean
  konfirmasiNama?: string | null
}): HasilValidasi {
  const { nama, kode, ringkasan, hapusPermanent } = params

  if (kode) {
    return gagal('FORM_BAWAAN', 'Form bawaan sistem tidak bisa dihapus.')
  }

  if (ringkasan.jumlahSubmit > 0 && !hapusPermanent) {
    return gagal(
      'FORM_PUNYA_ISIAN',
      `Form ini sudah punya ${ringkasan.jumlahSubmit} isian (${ringkasan.jumlahJawaban} jawaban) dari ` +
        `${ringkasan.jumlahVersi} versi. Hapus permanen akan menghapusnya juga dan tidak bisa dibatalkan.`,
    )
  }

  // Syarat jumlahSubmit > 0 agar form kosong tidak tertolak saat pemanggil mengirim hapusPermanent: true.
  if (
    hapusPermanent &&
    ringkasan.jumlahSubmit > 0 &&
    (params.konfirmasiNama ?? '').trim() !== nama
  ) {
    return gagal(
      'KONFIRMASI_NAMA_SALAH',
      `Ketik nama form persis ("${nama}") untuk melanjutkan penghapusan.`,
    )
  }

  return lolos
}
