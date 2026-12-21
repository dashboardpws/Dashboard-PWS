import { opsiEnum } from '@/lib/service/form-builder/sumber-opsi'
import { keCamelCase } from '@/lib/service/form-builder/validasi'
import type { TemplateField } from '@/lib/service/form-builder/template-field'

export const TIPE_KOLOM_GROUP = [
  'text',
  'textarea',
  'number',
  'select',
  'radio',
  'checkbox',
  'date',
  'time',
] as const

export type TipeKolomGroup = (typeof TIPE_KOLOM_GROUP)[number]

export type GroupColumnSpan = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 12

export const MIN_SPAN_KOLOM_GROUP = 2

export const GROUP_COLUMN_SPANS: readonly GroupColumnSpan[] = [
  2, 3, 4, 5, 6, 7, 8, 9, 10, 12,
]

export const LABEL_SPAN_GROUP: Record<GroupColumnSpan, string> = {
  2: '1/6',
  3: '1/4',
  4: '1/3',
  5: '5/12',
  6: '1/2',
  7: '7/12',
  8: '2/3',
  9: '3/4',
  10: '5/6',
  12: 'Penuh',
}

export const MAKS_KOLOM_PER_BARIS = 4

export interface GroupColumnOptionItem {
  value: string
  label: string
  aktif?: boolean
}

export interface GroupColumnDefinition {
  key: string
  label: string
  type: TipeKolomGroup
  options: string[]
  /** Opsi terstruktur (label + key opsional); paralel dengan `options` untuk kompatibilitas data lama. */
  optionItems?: GroupColumnOptionItem[]
  optionSourceType?: string | null
  optionSourceKey?: string | null
  required?: boolean
  active?: boolean
  placeholder?: string | null
  description?: string | null
  /** Opsi hasil resolusi server/enum saat runtime (tidak disimpan ke schema). */
  opsiDinamis?: Array<{ value: string; label: string }> | null
  /** Nomor baris pada grid 12-kolom (0-based). Absen pada data lama -> mengalir 2 kolom per baris. */
  row?: number
  /** Lebar field pada grid 12-kolom (2-10, atau 12). */
  span?: GroupColumnSpan
}

/** Baca daftar opsi terstruktur kolom group dengan fallback dari array string lama. */
export function opsiKolomTerstruktur(
  col: Pick<GroupColumnDefinition, 'options' | 'optionItems'>,
): GroupColumnOptionItem[] {
  if (col.optionItems !== undefined) {
    return col.optionItems
  }
  return col.options.map((item) => ({
    value: item,
    label: item,
    aktif: true,
  }))
}

export type SnapTargetGroup =
  | { posisi: 'kosong' }
  | { posisi: 'atas'; rowIndex: number }
  | { posisi: 'bawah'; rowIndex: number }
  | { posisi: 'kiri'; targetKey: string }
  | { posisi: 'kanan'; targetKey: string }

export function bolehDiDalamGroup(tipe: string): tipe is TipeKolomGroup {
  return (TIPE_KOLOM_GROUP as readonly string[]).includes(tipe)
}

export function kolomGroupDefault(jumlah: number): GroupColumnDefinition[] {
  const n = Math.max(1, jumlah)
  return Array.from({ length: n }, (_, index) => ({
    key: `kolom${index + 1}`,
    label: `Kolom ${index + 1}`,
    type: 'text',
    options: [],
    row: Math.floor(index / 2),
    span: n === 1 ? 12 : 6,
  }))
}

export function rataSpanBaris(jumlah: number): GroupColumnSpan[] {
  if (jumlah <= 1) return [12]
  if (jumlah === 2) return [6, 6]
  if (jumlah === 3) return [4, 4, 4]
  return [3, 3, 3, 3]
}

function normalisasiSpanBaris(
  baris: readonly GroupColumnDefinition[],
): GroupColumnDefinition[] {
  const panjang = baris.length
  if (panjang === 0) return []
  const semuaValid = baris.every(
    (c) => c.span !== undefined && GROUP_COLUMN_SPANS.includes(c.span),
  )
  const total = baris.reduce((acc, c) => acc + (c.span ?? 0), 0)
  if (semuaValid && total === 12) {
    return baris.map((c) => ({ ...c }))
  }
  const rata = rataSpanBaris(panjang)
  return baris.map((c, idx) => ({ ...c, span: rata[idx] ?? 3 }))
}

/** Kelompokkan daftar kolom menjadi baris-baris grid 12-kolom dengan fallback kompatibel data lama. */
export function susunBarisGroup(
  columns: readonly GroupColumnDefinition[],
): GroupColumnDefinition[][] {
  if (columns.length === 0) return []

  const pakaiRowEksplisit = columns.some((c) => c.row !== undefined)
  if (!pakaiRowEksplisit) {
    const baris: GroupColumnDefinition[][] = []
    for (let i = 0; i < columns.length; i += 2) {
      const potong = columns.slice(i, i + 2)
      baris.push(
        potong.map((c, idx) => ({
          ...c,
          row: Math.floor(i / 2),
          span: c.span ?? (potong.length === 1 && idx === 0 ? 12 : 6),
        })),
      )
    }
    return baris
  }

  const peta = new Map<number, GroupColumnDefinition[]>()
  for (const col of columns) {
    const r = col.row ?? 0
    const list = peta.get(r) ?? []
    list.push({ ...col })
    peta.set(r, list)
  }

  return [...peta.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, list], rowIndex) =>
      normalisasiSpanBaris(list).map((c) => ({ ...c, row: rowIndex })),
    )
}

function ratakanBaris(
  baris: readonly GroupColumnDefinition[][],
): GroupColumnDefinition[] {
  const keluar: GroupColumnDefinition[] = []
  baris
    .filter((b) => b.length > 0)
    .forEach((b, rowIndex) => {
      const rapih = normalisasiSpanBaris(b)
      for (const col of rapih) {
        keluar.push({ ...col, row: rowIndex })
      }
    })
  return keluar
}

/**
 * Snap field baru atau pindahkan field yang sudah ada ke zona snap (kiri/kanan/atas/bawah)
 * di dalam grid 12-kolom Group, seperti window snapping.
 */
export function snapKolomKeGroup(
  columns: readonly GroupColumnDefinition[],
  incoming: GroupColumnDefinition,
  target: SnapTargetGroup,
): GroupColumnDefinition[] {
  // Hindari drop ke diri sendiri pada sisi kiri/kanan.
  if (
    (target.posisi === 'kiri' || target.posisi === 'kanan') &&
    target.targetKey === incoming.key
  ) {
    return [...columns]
  }

  const barisAwal = susunBarisGroup(columns)
  // Catat indeks baris asal agar sisipan atas/bawah tetap akurat setelah item dicabut.
  const barisTanpaSumber: GroupColumnDefinition[][] = []
  let penyesuaianIndex = 0
  const targetRowAsal =
    target.posisi === 'atas' || target.posisi === 'bawah' ? target.rowIndex : -1

  barisAwal.forEach((b, idx) => {
    const sisa = b.filter((c) => c.key !== incoming.key)
    if (sisa.length === 0) {
      if (targetRowAsal >= 0 && idx < targetRowAsal) {
        penyesuaianIndex += 1
      }
      return
    }
    if (sisa.length !== b.length) {
      // Baris yang kehilangan satu field diseimbangkan ulang lebarnya.
      const rata = rataSpanBaris(sisa.length)
      barisTanpaSumber.push(sisa.map((c, i) => ({ ...c, span: rata[i] ?? 3 })))
    } else {
      barisTanpaSumber.push(sisa)
    }
  })

  if (target.posisi === 'kosong' || barisTanpaSumber.length === 0) {
    return [{ ...incoming, row: 0, span: 12 }]
  }

  if (target.posisi === 'atas') {
    const idx = Math.max(
      0,
      Math.min(target.rowIndex - penyesuaianIndex, barisTanpaSumber.length),
    )
    barisTanpaSumber.splice(idx, 0, [{ ...incoming, span: 12 }])
    return ratakanBaris(barisTanpaSumber)
  }

  if (target.posisi === 'bawah') {
    const idx = Math.max(
      0,
      Math.min(target.rowIndex - penyesuaianIndex + 1, barisTanpaSumber.length),
    )
    barisTanpaSumber.splice(idx, 0, [{ ...incoming, span: 12 }])
    return ratakanBaris(barisTanpaSumber)
  }

  const rowIdx = barisTanpaSumber.findIndex((b) =>
    b.some((c) => c.key === target.targetKey),
  )
  if (rowIdx === -1) {
    barisTanpaSumber.push([{ ...incoming, span: 12 }])
    return ratakanBaris(barisTanpaSumber)
  }

  const barisTarget = [...barisTanpaSumber[rowIdx]!]
  if (barisTarget.length >= MAKS_KOLOM_PER_BARIS) {
    const sisipBaris = target.posisi === 'kiri' ? rowIdx : rowIdx + 1
    barisTanpaSumber.splice(sisipBaris, 0, [{ ...incoming, span: 12 }])
    return ratakanBaris(barisTanpaSumber)
  }

  const colIdx = barisTarget.findIndex((c) => c.key === target.targetKey)
  const sisipDi = target.posisi === 'kiri' ? colIdx : colIdx + 1
  barisTarget.splice(sisipDi, 0, { ...incoming })
  const rata = rataSpanBaris(barisTarget.length)
  barisTanpaSumber[rowIdx] = barisTarget.map((c, i) => ({
    ...c,
    span: rata[i] ?? 3,
  }))
  return ratakanBaris(barisTanpaSumber)
}

function pasanganSpanDua(span: GroupColumnSpan): GroupColumnSpan {
  const sisa = 12 - span
  if (GROUP_COLUMN_SPANS.includes(sisa as GroupColumnSpan)) {
    return sisa as GroupColumnSpan
  }
  return 6
}

/** Ubah lebar satu field dan otomatis seimbangkan rekan sebarisnya agar tetap pas 12 kolom. */
export function ubahSpanKolomGroup(
  columns: readonly GroupColumnDefinition[],
  columnKey: string,
  spanBaru: GroupColumnSpan,
): GroupColumnDefinition[] {
  const baris = susunBarisGroup(columns)
  const rowIdx = baris.findIndex((b) => b.some((c) => c.key === columnKey))
  if (rowIdx === -1) return [...columns]

  const targetBaris = baris[rowIdx]!
  if (targetBaris.length === 1) {
    baris[rowIdx] = [{ ...targetBaris[0]!, span: 12 }]
    return ratakanBaris(baris)
  }

  if (spanBaru === 12) {
    const dipilih = targetBaris.find((c) => c.key === columnKey)!
    const lainnya = targetBaris.filter((c) => c.key !== columnKey)
    const rataLain = rataSpanBaris(lainnya.length)
    baris.splice(
      rowIdx,
      1,
      [{ ...dipilih, span: 12 }],
      lainnya.map((c, i) => ({ ...c, span: rataLain[i] ?? 6 })),
    )
    return ratakanBaris(baris)
  }

  if (targetBaris.length === 2) {
    const lawan = pasanganSpanDua(spanBaru)
    baris[rowIdx] = targetBaris.map((c) => ({
      ...c,
      span: c.key === columnKey ? spanBaru : lawan,
    }))
    return ratakanBaris(baris)
  }

  if (targetBaris.length === 3) {
    // Di baris 3-kolom, ukuran yang pas 12 kolom adalah 6+3+3 atau 4+4+4.
    if (spanBaru === 6) {
      baris[rowIdx] = targetBaris.map((c) => ({
        ...c,
        span: c.key === columnKey ? 6 : 3,
      }))
      return ratakanBaris(baris)
    }
    if (spanBaru === 4 || spanBaru === 3) {
      baris[rowIdx] = targetBaris.map((c) => ({ ...c, span: 4 }))
      return ratakanBaris(baris)
    }
    // Lebar 8 atau 9 tidak muat bersama 2 kolom lain -> pisahkan kolom terakhir ke baris bawah.
    const dipilih = targetBaris.find((c) => c.key === columnKey)!
    const lainnya = targetBaris.filter((c) => c.key !== columnKey)
    const pendamping = lainnya[0]!
    const turun = lainnya[1]!
    baris.splice(
      rowIdx,
      1,
      [
        { ...dipilih, span: spanBaru },
        { ...pendamping, span: pasanganSpanDua(spanBaru) },
      ],
      [{ ...turun, span: 12 }],
    )
    return ratakanBaris(baris)
  }

  // Baris 4-kolom hanya bisa muat 3+3+3+3 jika semua tetap sebaris; jika diperbesar, turunkan sisanya.
  if (spanBaru === 3) {
    baris[rowIdx] = targetBaris.map((c) => ({ ...c, span: 3 }))
    return ratakanBaris(baris)
  }
  const dipilih = targetBaris.find((c) => c.key === columnKey)!
  const lainnya = targetBaris.filter((c) => c.key !== columnKey)
  if (spanBaru === 6 && lainnya.length >= 2) {
    const [a, b, ...sisa] = lainnya
    baris.splice(
      rowIdx,
      1,
      [
        { ...dipilih, span: 6 },
        { ...a!, span: 3 },
        { ...b!, span: 3 },
      ],
      ...sisa.map((item) => [{ ...item, span: 12 as const }]),
    )
    return ratakanBaris(baris)
  }
  const [pendamping, ...turun] = lainnya
  const rataTurun = rataSpanBaris(turun.length)
  baris.splice(
    rowIdx,
    1,
    [
      { ...dipilih, span: spanBaru },
      { ...pendamping!, span: pasanganSpanDua(spanBaru) },
    ],
    turun.map((c, i) => ({ ...c, span: rataTurun[i] ?? 6 })),
  )
  return ratakanBaris(baris)
}

export function terapkanPresetBaris(
  columns: readonly GroupColumnDefinition[],
  rowIndex: number,
  spans: readonly GroupColumnSpan[],
): GroupColumnDefinition[] {
  const baris = susunBarisGroup(columns)
  const target = baris[rowIndex]
  if (!target || target.length !== spans.length) return [...columns]
  baris[rowIndex] = target.map((c, i) => ({ ...c, span: spans[i]! }))
  return ratakanBaris(baris)
}

/**
 * Hitung span baris saat menggeser pemisah di antara kolom `edgeIndex` dan `edgeIndex + 1`.
 * Hanya dua kolom yang mengapit pemisah yang berubah; kolom di sisi kiri pemisah
 * diprioritaskan mengikuti posisi pointer, dan sisanya diberikan ke kolom kanan.
 */
export function hitungSpanGeserBatas(
  spansAwal: readonly GroupColumnSpan[],
  edgeIndex: number,
  posisiKolomPointer: number,
): GroupColumnSpan[] {
  if (edgeIndex < 0 || edgeIndex >= spansAwal.length - 1) {
    return [...spansAwal]
  }
  const kolomSebelum = spansAwal
    .slice(0, edgeIndex)
    .reduce((acc, s) => acc + s, 0)
  const totalPasangan = spansAwal[edgeIndex]! + spansAwal[edgeIndex + 1]!
  const maksKiri = totalPasangan - MIN_SPAN_KOLOM_GROUP
  if (maksKiri < MIN_SPAN_KOLOM_GROUP) {
    return [...spansAwal]
  }

  const targetKiri = Math.round(posisiKolomPointer - kolomSebelum)
  const kiriBaru = Math.max(
    MIN_SPAN_KOLOM_GROUP,
    Math.min(maksKiri, targetKiri),
  ) as GroupColumnSpan
  const kananBaru = (totalPasangan - kiriBaru) as GroupColumnSpan

  return spansAwal.map((s, idx) => {
    if (idx === edgeIndex) return kiriBaru
    if (idx === edgeIndex + 1) return kananBaru
    return s
  })
}

export function hapusKolomGroup(
  columns: readonly GroupColumnDefinition[],
  columnKey: string,
): GroupColumnDefinition[] {
  const baris = susunBarisGroup(columns)
    .map((b) => {
      const sisa = b.filter((c) => c.key !== columnKey)
      if (sisa.length === 0) return []
      if (sisa.length !== b.length) {
        const rata = rataSpanBaris(sisa.length)
        return sisa.map((c, i) => ({ ...c, span: rata[i] ?? 6 }))
      }
      return sisa
    })
    .filter((b) => b.length > 0)
  return ratakanBaris(baris)
}

export function buatKeyKolomUnik(
  dasar: string,
  existingKeys: ReadonlySet<string>,
): string {
  const bersih = keCamelCase(dasar) || 'kolom'
  if (!existingKeys.has(bersih)) return bersih
  let n = 2
  while (existingKeys.has(`${bersih}${n}`)) n += 1
  return `${bersih}${n}`
}

const LABEL_DEFAULT_TIPE_KOLOM: Record<TipeKolomGroup, string> = {
  text: 'Teks pendek',
  textarea: 'Teks panjang',
  number: 'Angka',
  select: 'Daftar pilihan',
  radio: 'Opsi (Pilih 1)',
  checkbox: 'Checkbox',
  date: 'Tanggal',
  time: 'Waktu',
}

export function buatKolomDariPalette(
  tipe: TipeKolomGroup,
  existingKeys: ReadonlySet<string>,
): GroupColumnDefinition {
  const label = LABEL_DEFAULT_TIPE_KOLOM[tipe]
  const key = buatKeyKolomUnik(tipe, existingKeys)
  const opsiAwal =
    tipe === 'select' || tipe === 'radio' ? ['Pilihan 1', 'Pilihan 2'] : []
  return {
    key,
    label,
    type: tipe,
    options: opsiAwal,
    optionItems: opsiAwal.map((o) => ({
      value: keCamelCase(o) || o,
      label: o,
      aktif: true,
    })),
    optionSourceType: null,
    optionSourceKey: null,
    required: false,
    active: true,
    placeholder: null,
    description: null,
    span: 12,
  }
}

export function buatKolomDariTemplate(
  template: TemplateField,
  existingKeys: ReadonlySet<string>,
): GroupColumnDefinition | null {
  if (!bolehDiDalamGroup(template.tipe)) return null
  const key = buatKeyKolomUnik(template.nama || template.label, existingKeys)
  const enumOpsi =
    template.optionSourceType === 'enum' && template.optionSourceKey
      ? (opsiEnum(template.optionSourceKey) ?? [])
      : []
  const options =
    enumOpsi.length > 0
      ? enumOpsi.map((o) => o.label)
      : !template.optionSourceType &&
          (template.tipe === 'select' || template.tipe === 'radio')
        ? ['Pilihan 1', 'Pilihan 2']
        : []
  return {
    key,
    label: template.label,
    type: template.tipe,
    options,
    optionItems:
      template.optionSourceType !== null
        ? []
        : options.map((o) => ({
            value: keCamelCase(o) || o,
            label: o,
            aktif: true,
          })),
    optionSourceType: template.optionSourceType,
    optionSourceKey: template.optionSourceKey,
    required: false,
    active: true,
    placeholder: null,
    description: null,
    span: 12,
  }
}

export const CLASS_COL_SPAN: Record<GroupColumnSpan, string> = {
  2: 'sm:col-span-2',
  3: 'sm:col-span-3',
  4: 'sm:col-span-4',
  5: 'sm:col-span-5',
  6: 'sm:col-span-6',
  7: 'sm:col-span-7',
  8: 'sm:col-span-8',
  9: 'sm:col-span-9',
  10: 'sm:col-span-10',
  12: 'sm:col-span-12',
}
