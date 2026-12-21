import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'
import { DynamicField } from '@/components/survey/DynamicField'
import { kolomGroupDefault } from '@/lib/form-builder/group-columns'
import { cariSumber, opsiEnum } from '@/lib/service/form-builder/sumber-opsi'
import type { FieldRuntime } from '@/lib/server/survey/form-runtime.server'
import type { TemplateField } from '@/lib/service/form-builder/template-field'
import { TIPE_FIELD_LABELS } from './types'
import type { PaletteItem, TipeFieldEditor } from './types'

export type HoverPreviewTarget =
  | { kind: 'palette'; item: PaletteItem; rect: DOMRect }
  | { kind: 'template'; template: TemplateField; rect: DOMRect }

const MAKS_OPSI_PREVIEW = 4

// Miniatur ilustrasi lokal agar pratinjau unggah gambar tidak bergantung pada aset eksternal.
const CONTOH_FOTO_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120">
    <rect width="240" height="120" fill="#e2f2ec"/>
    <circle cx="182" cy="36" r="14" fill="#9bd1bf"/>
    <path d="M0 96 L64 46 L118 88 L156 60 L240 108 L240 120 L0 120 Z" fill="#0c6e58" opacity="0.28"/>
    <path d="M0 108 L82 64 L148 102 L198 76 L240 104 L240 120 L0 120 Z" fill="#0c6e58" opacity="0.52"/>
  </svg>`,
)}`

function abaikan(): void {}

interface DemoSpec {
  field: FieldRuntime
  sisaOpsi: number
  subteks: string | null
  teksKetik?: string
  angkaKetik?: string
  tanggalIsi?: string
  waktuIsi?: string
  opsiSelect?: Array<{ value: string; label: string }>
}

function buatSpecPalette(tipe: TipeFieldEditor): DemoSpec {
  const dasar: FieldRuntime = {
    id: `hover-preview-${tipe}`,
    nama: tipe,
    label: TIPE_FIELD_LABELS[tipe],
    tipe,
    deskripsi: null,
    placeholder: null,
    wajib: false,
    urutan: 0,
    jumlahKolom: null,
    groupColumns: [],
    aktif: true,
    opsi: [],
    opsiDinamis: null,
    sumberOpsiTidakDikenali: false,
    sumberOpsiLabel: null,
    cariWarga: null,
  }

  switch (tipe) {
    case 'text':
      return {
        field: {
          ...dasar,
          label: 'Nama lengkap',
          placeholder: 'Ketik jawaban singkat...',
        },
        sisaOpsi: 0,
        subteks: null,
        teksKetik: 'Siti Aminah',
      }
    case 'textarea':
      return {
        field: {
          ...dasar,
          label: 'Catatan kunjungan',
          placeholder: 'Tulis uraian lebih detail...',
        },
        sisaOpsi: 0,
        subteks: null,
        teksKetik: 'Kondisi stabil, kontrol bulan depan.',
      }
    case 'number':
      return {
        field: {
          ...dasar,
          label: 'Berat badan (kg)',
          placeholder: 'Contoh: 58',
        },
        sisaOpsi: 0,
        subteks: null,
        angkaKetik: '58',
      }
    case 'select': {
      const opsi = [
        { value: 'opsi1', label: 'Posyandu Melati' },
        { value: 'opsi2', label: 'Posyandu Mawar' },
        { value: 'opsi3', label: 'Pustu Sukamaju' },
      ]
      return {
        field: {
          ...dasar,
          label: 'Lokasi layanan',
          opsi: opsi.map((o, i) => ({ ...o, urutan: i, aktif: true })),
        },
        sisaOpsi: 0,
        subteks: null,
        opsiSelect: opsi,
      }
    }
    case 'radio':
      return {
        field: {
          ...dasar,
          label: 'Sudah imunisasi?',
          opsi: [
            { value: 'ya', label: 'Ya', urutan: 0, aktif: true },
            { value: 'belum', label: 'Belum', urutan: 1, aktif: true },
          ],
        },
        sisaOpsi: 0,
        subteks: null,
      }
    case 'checkbox':
      return {
        field: {
          ...dasar,
          label: 'Keluhan yang dirasakan',
          opsi: [
            { value: 'demam', label: 'Demam', urutan: 0, aktif: true },
            { value: 'batuk', label: 'Batuk', urutan: 1, aktif: true },
          ],
        },
        sisaOpsi: 0,
        subteks: null,
      }
    case 'date':
      return {
        field: { ...dasar, label: 'Tanggal kunjungan' },
        sisaOpsi: 0,
        subteks: null,
        tanggalIsi: '2026-06-15',
      }
    case 'time':
      return {
        field: { ...dasar, label: 'Jam pemeriksaan' },
        sisaOpsi: 0,
        subteks: null,
        waktuIsi: '09:30',
      }
    case 'image':
      return {
        field: { ...dasar, label: 'Foto kegiatan' },
        sisaOpsi: 0,
        subteks: null,
      }
    case 'file':
      return {
        field: { ...dasar, label: 'Lampiran file' },
        sisaOpsi: 0,
        subteks: null,
      }
    case 'group':
      return {
        field: {
          ...dasar,
          label: 'Daftar anggota',
          jumlahKolom: 2,
          groupColumns: kolomGroupDefault(2),
        },
        sisaOpsi: 0,
        subteks: null,
      }
  }
}

function buatSpecTemplate(template: TemplateField): DemoSpec {
  const source = cariSumber(template.optionSourceType, template.optionSourceKey)
  const semuaEnum =
    source && !source.perluServer ? (opsiEnum(source.key) ?? null) : null
  const opsiDipotong = semuaEnum ? semuaEnum.slice(0, MAKS_OPSI_PREVIEW) : null
  const sisaOpsi = semuaEnum
    ? Math.max(0, semuaEnum.length - MAKS_OPSI_PREVIEW)
    : 0

  const placeholder: Record<string, string> = {
    nama: 'Cari atau ketik nama warga...',
    nama_kk: 'Cari atau ketik nama KK...',
    nik: '16 digit NIK...',
    alamat: 'Jl. Melati No. 12...',
    rt: 'Contoh: 3',
    rw: 'Contoh: 5',
  }

  const teksContoh: Record<string, string> = {
    nama: 'Siti Aminah',
    nama_kk: 'Budi Santoso',
    nik: '3273010101900001',
    alamat: 'Jl. Melati No. 12',
  }

  const angkaContoh: Record<string, string> = {
    rt: '3',
    rw: '5',
  }

  const selectContoh: Record<
    string,
    Array<{ value: string; label: string }>
  > = {
    petugas: [
      { value: 'u1', label: 'Bidan Ani — Posyandu Melati' },
      { value: 'u2', label: 'Kader Rina — Posyandu Mawar' },
    ],
    faskes: [
      { value: 'f1', label: 'Posyandu Melati — Posyandu' },
      { value: 'f2', label: 'Pustu Sukamaju — Pustu' },
    ],
  }

  const field: FieldRuntime = {
    id: `hover-template-${template.id}`,
    nama: template.nama,
    label: template.label,
    tipe: template.tipe,
    deskripsi: null,
    placeholder: placeholder[template.nama] ?? null,
    wajib: false,
    urutan: 0,
    jumlahKolom: null,
    groupColumns: [],
    aktif: true,
    opsi: [],
    opsiDinamis: opsiDipotong
      ? opsiDipotong.map((o, i) => ({
          value: o.value,
          label: o.label,
          urutan: i,
        }))
      : null,
    sumberOpsiTidakDikenali: false,
    sumberOpsiLabel: source?.label ?? null,
    // Nonaktifkan cariWarga di pratinjau hover agar tidak memicu request server.
    cariWarga: null,
  }

  return {
    field,
    sisaOpsi,
    subteks: template.hint,
    teksKetik: teksContoh[template.nama],
    angkaKetik: angkaContoh[template.nama],
    tanggalIsi: template.tipe === 'date' ? '1995-08-17' : undefined,
    opsiSelect:
      template.tipe === 'select'
        ? (selectContoh[template.nama] ?? [
            { value: 'opsi1', label: 'Pilihan 1' },
            { value: 'opsi2', label: 'Pilihan 2' },
          ])
        : undefined,
  }
}

interface CursorState {
  x: number
  y: number
  visible: boolean
  pressing: boolean
}

function clampDalamStage(
  stage: HTMLElement | null,
  x: number,
  y: number,
): { x: number; y: number } {
  if (!stage) return { x: Math.max(8, x), y: Math.max(8, y) }
  const s = stage.getBoundingClientRect()
  const maxX = Math.max(8, s.width - 22)
  const maxY = Math.max(8, s.height - 24)
  return {
    x: Math.min(Math.max(8, x), maxX),
    y: Math.min(Math.max(8, y), maxY),
  }
}

function titikElemen(
  stage: HTMLElement | null,
  el: Element | null,
  offsetXRatio = 0.5,
  offsetYRatio = 0.55,
): { x: number; y: number } {
  if (!stage || !el) return clampDalamStage(stage, 140, 48)
  const s = stage.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  return clampDalamStage(
    stage,
    r.left - s.left + r.width * offsetXRatio,
    r.top - s.top + r.height * offsetYRatio,
  )
}

function titikAwalStage(stage: HTMLElement | null): { x: number; y: number } {
  if (!stage) return { x: 220, y: 48 }
  const s = stage.getBoundingClientRect()
  return clampDalamStage(stage, s.width - 26, s.height - 26)
}

function AnimasiFieldStage({ spec }: { spec: DemoSpec }) {
  const { field } = spec
  const stageRef = useRef<HTMLDivElement>(null)
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const [value, setValue] = useState<unknown>(() => {
    if (!reducedMotion) return field.tipe === 'checkbox' ? [] : ''
    switch (field.tipe) {
      case 'text':
      case 'textarea':
        return spec.teksKetik ?? 'Contoh isian'
      case 'number':
        return Number(spec.angkaKetik ?? '58')
      case 'select':
        return spec.opsiSelect?.[1]?.value ?? spec.opsiSelect?.[0]?.value ?? ''
      case 'radio':
        return field.opsiDinamis?.[0]?.value ?? field.opsi[0]?.value ?? ''
      case 'checkbox':
        return field.opsi.map((o) => o.value)
      case 'date':
        return spec.tanggalIsi ?? '2026-06-15'
      case 'time':
        return spec.waktuIsi ?? '09:30'
      case 'image':
        return [{ name: 'kunjungan.jpg', dataUrl: CONTOH_FOTO_URL }]
      case 'group':
        return [{ kolom1: 'Siti', kolom2: '32' }]
      default:
        return ''
    }
  })

  const [focused, setFocused] = useState(false)
  const [selectOpen, setSelectOpen] = useState(false)
  const [selectHoverIdx, setSelectHoverIdx] = useState<number | null>(null)
  const [cursor, setCursor] = useState<CursorState>({
    x: 248,
    y: 96,
    visible: false,
    pressing: false,
  })
  const [ripple, setRipple] = useState<{
    id: number
    x: number
    y: number
  } | null>(null)

  useEffect(() => {
    if (reducedMotion || field.tipe === 'file') return

    const timers: ReturnType<typeof setTimeout>[] = []
    let rippleCounter = 0
    let aktif = true

    const jadwalkan = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        if (aktif) fn()
      }, ms)
      timers.push(id)
    }

    const klikDi = (pt: { x: number; y: number }, tMulai: number) => {
      jadwalkan(() => {
        const clamped = clampDalamStage(stageRef.current, pt.x, pt.y)
        setCursor({ x: clamped.x, y: clamped.y, visible: true, pressing: true })
        setRipple({ id: ++rippleCounter, x: clamped.x, y: clamped.y })
      }, tMulai)
      jadwalkan(() => {
        setCursor((c) => ({ ...c, pressing: false }))
      }, tMulai + 150)
    }

    const jalankanSiklus = () => {
      setFocused(false)
      setSelectOpen(false)
      setSelectHoverIdx(null)
      setRipple(null)

      const awal = titikAwalStage(stageRef.current)

      if (field.tipe === 'text' || field.tipe === 'textarea') {
        const teks = spec.teksKetik ?? 'Contoh isian'
        setValue('')
        setCursor({ x: awal.x, y: awal.y, visible: true, pressing: false })

        jadwalkan(() => {
          const el = stageRef.current?.querySelector('input, textarea') ?? null
          const pt = titikElemen(stageRef.current, el, 0.36, 0.55)
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 120)

        jadwalkan(() => {
          const el = stageRef.current?.querySelector('input, textarea') ?? null
          const pt = titikElemen(stageRef.current, el, 0.36, 0.55)
          klikDi(pt, 0)
          setFocused(true)
        }, 560)

        jadwalkan(() => {
          const el = stageRef.current?.querySelector('input, textarea') ?? null
          const pt = titikElemen(stageRef.current, el, 0.84, 0.72)
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 780)

        const jedaHuruf = field.tipe === 'textarea' ? 42 : 68
        for (let i = 1; i <= teks.length; i++) {
          const potongan = teks.slice(0, i)
          jadwalkan(() => setValue(potongan), 840 + i * jedaHuruf)
        }

        const selesaiKetik = 840 + teks.length * jedaHuruf
        jadwalkan(() => setFocused(false), selesaiKetik + 900)
        jadwalkan(jalankanSiklus, selesaiKetik + 1450)
        return
      }

      if (field.tipe === 'number') {
        const angka = spec.angkaKetik ?? '58'
        setValue('')
        setCursor({ x: awal.x, y: awal.y, visible: true, pressing: false })

        jadwalkan(() => {
          const el = stageRef.current?.querySelector('input') ?? null
          const pt = titikElemen(stageRef.current, el, 0.32, 0.55)
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 120)

        jadwalkan(() => {
          const el = stageRef.current?.querySelector('input') ?? null
          const pt = titikElemen(stageRef.current, el, 0.32, 0.55)
          klikDi(pt, 0)
          setFocused(true)
        }, 560)

        for (let i = 1; i <= angka.length; i++) {
          const val = Number(angka.slice(0, i))
          jadwalkan(() => setValue(val), 820 + i * 160)
        }

        const selesai = 820 + angka.length * 160
        jadwalkan(() => setFocused(false), selesai + 1100)
        jadwalkan(jalankanSiklus, selesai + 1650)
        return
      }

      if (field.tipe === 'date' || field.tipe === 'time') {
        const isi =
          field.tipe === 'date'
            ? (spec.tanggalIsi ?? '2026-06-15')
            : (spec.waktuIsi ?? '09:30')
        setValue('')
        setCursor({ x: awal.x, y: awal.y, visible: true, pressing: false })

        jadwalkan(() => {
          const el = stageRef.current?.querySelector('input') ?? null
          const pt = titikElemen(stageRef.current, el, 0.42, 0.55)
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 120)

        jadwalkan(() => {
          const el = stageRef.current?.querySelector('input') ?? null
          const pt = titikElemen(stageRef.current, el, 0.42, 0.55)
          klikDi(pt, 0)
          setFocused(true)
        }, 560)

        jadwalkan(() => setValue(isi), 860)
        jadwalkan(() => setFocused(false), 2100)
        jadwalkan(jalankanSiklus, 2700)
        return
      }

      if (field.tipe === 'radio') {
        const daftar = field.opsiDinamis ?? field.opsi
        const opsi1 = daftar[0]?.value ?? ''
        const opsi2 = daftar[1]?.value ?? opsi1
        setValue('')
        setCursor({ x: awal.x, y: awal.y, visible: true, pressing: false })

        jadwalkan(() => {
          const labels = stageRef.current?.querySelectorAll('label')
          const pt = titikElemen(
            stageRef.current,
            labels?.[0] ?? null,
            0.35,
            0.5,
          )
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 140)

        jadwalkan(() => {
          const labels = stageRef.current?.querySelectorAll('label')
          const pt = titikElemen(
            stageRef.current,
            labels?.[0] ?? null,
            0.35,
            0.5,
          )
          klikDi(pt, 0)
          setValue(opsi1)
        }, 580)

        if (opsi2 && opsi2 !== opsi1) {
          jadwalkan(() => {
            const labels = stageRef.current?.querySelectorAll('label')
            const pt = titikElemen(
              stageRef.current,
              labels?.[1] ?? null,
              0.35,
              0.5,
            )
            setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
          }, 1300)

          jadwalkan(() => {
            const labels = stageRef.current?.querySelectorAll('label')
            const pt = titikElemen(
              stageRef.current,
              labels?.[1] ?? null,
              0.35,
              0.5,
            )
            klikDi(pt, 0)
            setValue(opsi2)
          }, 1720)
        }

        jadwalkan(jalankanSiklus, 3100)
        return
      }

      if (field.tipe === 'checkbox') {
        const opsi1 = field.opsi[0]?.value ?? ''
        const opsi2 = field.opsi[1]?.value ?? ''
        setValue([])
        setCursor({ x: awal.x, y: awal.y, visible: true, pressing: false })

        jadwalkan(() => {
          const labels = stageRef.current?.querySelectorAll('label')
          const pt = titikElemen(
            stageRef.current,
            labels?.[0] ?? null,
            0.14,
            0.5,
          )
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 140)

        jadwalkan(() => {
          const labels = stageRef.current?.querySelectorAll('label')
          const pt = titikElemen(
            stageRef.current,
            labels?.[0] ?? null,
            0.14,
            0.5,
          )
          klikDi(pt, 0)
          setValue(opsi1 ? [opsi1] : [])
        }, 560)

        if (opsi2) {
          jadwalkan(() => {
            const labels = stageRef.current?.querySelectorAll('label')
            const pt = titikElemen(
              stageRef.current,
              labels?.[1] ?? null,
              0.14,
              0.5,
            )
            setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
          }, 1180)

          jadwalkan(() => {
            const labels = stageRef.current?.querySelectorAll('label')
            const pt = titikElemen(
              stageRef.current,
              labels?.[1] ?? null,
              0.14,
              0.5,
            )
            klikDi(pt, 0)
            setValue([opsi1, opsi2])
          }, 1580)
        }

        jadwalkan(jalankanSiklus, 3000)
        return
      }

      if (field.tipe === 'select') {
        const pilihan = spec.opsiSelect ?? []
        const targetIdx = pilihan.length > 1 ? 1 : 0
        setValue('')
        setCursor({ x: awal.x, y: awal.y, visible: true, pressing: false })

        jadwalkan(() => {
          const trigger =
            stageRef.current?.querySelector('[data-preview-select]') ?? null
          const pt = titikElemen(stageRef.current, trigger, 0.65, 0.5)
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 140)

        jadwalkan(() => {
          const trigger =
            stageRef.current?.querySelector('[data-preview-select]') ?? null
          const pt = titikElemen(stageRef.current, trigger, 0.65, 0.5)
          klikDi(pt, 0)
          setFocused(true)
          setSelectOpen(true)
        }, 560)

        jadwalkan(() => {
          const item =
            stageRef.current?.querySelector(
              `[data-preview-option="${targetIdx}"]`,
            ) ?? null
          const pt = titikElemen(stageRef.current, item, 0.42, 0.5)
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
          setSelectHoverIdx(targetIdx)
        }, 1050)

        jadwalkan(() => {
          const item =
            stageRef.current?.querySelector(
              `[data-preview-option="${targetIdx}"]`,
            ) ?? null
          const pt = titikElemen(stageRef.current, item, 0.42, 0.5)
          klikDi(pt, 0)
          setValue(pilihan[targetIdx]?.value ?? '')
          setSelectOpen(false)
          setSelectHoverIdx(null)
          setFocused(false)
        }, 1540)

        jadwalkan(() => {
          const trigger =
            stageRef.current?.querySelector('[data-preview-select]') ?? null
          const pt = titikElemen(stageRef.current, trigger, 0.82, 0.55)
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 1600)

        jadwalkan(jalankanSiklus, 2950)
        return
      }

      if (field.tipe === 'image') {
        setValue([])
        setCursor({ x: awal.x, y: awal.y, visible: true, pressing: false })

        jadwalkan(() => {
          const zone = stageRef.current?.querySelector('label, button') ?? null
          const pt = titikElemen(stageRef.current, zone, 0.5, 0.52)
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 140)

        jadwalkan(() => {
          const zone = stageRef.current?.querySelector('label, button') ?? null
          const pt = titikElemen(stageRef.current, zone, 0.5, 0.52)
          klikDi(pt, 0)
          setFocused(true)
        }, 580)

        jadwalkan(() => {
          setValue([{ name: 'kunjungan.jpg', dataUrl: CONTOH_FOTO_URL }])
          setFocused(false)
        }, 900)

        jadwalkan(() => {
          const istirahat = titikAwalStage(stageRef.current)
          setCursor((c) => ({ ...c, x: istirahat.x, y: istirahat.y }))
        }, 960)

        jadwalkan(jalankanSiklus, 3000)
        return
      }

      if (field.tipe === 'group') {
        setValue([])
        setCursor({ x: awal.x, y: awal.y, visible: true, pressing: false })

        jadwalkan(() => {
          const btn = stageRef.current?.querySelector('button') ?? null
          const pt = titikElemen(stageRef.current, btn, 0.5, 0.5)
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 140)

        jadwalkan(() => {
          const btn = stageRef.current?.querySelector('button') ?? null
          const pt = titikElemen(stageRef.current, btn, 0.5, 0.5)
          klikDi(pt, 0)
          setValue([{ kolom1: '', kolom2: '' }])
        }, 560)

        jadwalkan(() => {
          const inputs = stageRef.current?.querySelectorAll('input')
          const pt = titikElemen(
            stageRef.current,
            inputs?.[0] ?? null,
            0.4,
            0.5,
          )
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 1020)

        jadwalkan(() => {
          const inputs = stageRef.current?.querySelectorAll('input')
          const pt = titikElemen(
            stageRef.current,
            inputs?.[0] ?? null,
            0.4,
            0.5,
          )
          klikDi(pt, 0)
        }, 1360)

        const nama = 'Siti'
        for (let i = 1; i <= nama.length; i++) {
          const s = nama.slice(0, i)
          jadwalkan(() => setValue([{ kolom1: s, kolom2: '' }]), 1520 + i * 95)
        }

        jadwalkan(() => {
          const inputs = stageRef.current?.querySelectorAll('input')
          const pt = titikElemen(
            stageRef.current,
            inputs?.[1] ?? null,
            0.4,
            0.5,
          )
          setCursor({ x: pt.x, y: pt.y, visible: true, pressing: false })
        }, 2050)

        jadwalkan(() => {
          const inputs = stageRef.current?.querySelectorAll('input')
          const pt = titikElemen(
            stageRef.current,
            inputs?.[1] ?? null,
            0.4,
            0.5,
          )
          klikDi(pt, 0)
          setValue([{ kolom1: nama, kolom2: '32' }])
        }, 2420)

        jadwalkan(jalankanSiklus, 3850)
      }
    }

    jalankanSiklus()
    return () => {
      aktif = false
      for (const id of timers) clearTimeout(id)
    }
  }, [field, reducedMotion, spec])

  const pilihanSelect = spec.opsiSelect ?? []
  const labelSelectTerpilih =
    pilihanSelect.find((o) => o.value === value)?.label ?? ''

  return (
    <div
      ref={stageRef}
      className={`relative [&_textarea]:min-h-14 [&_textarea]:py-1.5 ${
        focused
          ? '[&_input]:border-accent [&_input]:ring-2 [&_input]:ring-accent-light [&_textarea]:border-accent [&_textarea]:ring-2 [&_textarea]:ring-accent-light'
          : ''
      }`}
    >
      {field.tipe === 'select' ? (
        <div className="grid gap-1.5">
          <span className="text-xs font-semibold text-ink">{field.label}</span>
          <div className="relative">
            <div
              data-preview-select
              className={`flex min-h-11 items-center justify-between gap-2 rounded-[6px] border bg-surface px-3.5 text-sm transition-[border-color,box-shadow] duration-180 ${
                focused
                  ? 'border-accent ring-2 ring-accent-light'
                  : 'border-control'
              }`}
            >
              <span
                className={
                  labelSelectTerpilih
                    ? 'truncate text-ink'
                    : 'truncate text-muted-soft'
                }
              >
                {labelSelectTerpilih || 'Pilih'}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted transition-transform duration-180 ${
                  selectOpen ? 'rotate-180' : ''
                }`}
              />
            </div>

            {selectOpen ? (
              <div className="preview-popover-enter mt-1 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-sm">
                {pilihanSelect.map((opt, idx) => (
                  <div
                    key={opt.value}
                    data-preview-option={idx}
                    className={`truncate px-3 py-1.5 text-xs transition-colors duration-140 ${
                      selectHoverIdx === idx
                        ? 'bg-accent-light font-semibold text-accent-ink'
                        : 'text-ink'
                    }`}
                  >
                    {opt.label}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <DynamicField field={field} value={value} onChange={abaikan} />
      )}

      {ripple ? (
        <span
          key={ripple.id}
          aria-hidden="true"
          className="preview-click-ripple pointer-events-none absolute z-10 h-5 w-5 rounded-full border-2 border-accent bg-accent/15"
          style={{ left: ripple.x, top: ripple.y }}
        />
      ) : null}

      {cursor.visible ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
          style={{
            transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0) scale(${
              cursor.pressing ? 0.88 : 1
            })`,
            transition:
              'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease-out',
          }}
        >
          <svg
            width="20"
            height="22"
            viewBox="0 0 20 22"
            fill="none"
            className="drop-shadow-[0_2px_4px_rgba(14,26,22,0.28)]"
          >
            <path
              d="M2.5 2L17 11.4L10.3 12.6L7.2 19.2L2.5 2Z"
              fill="#0e1a16"
              stroke="#ffffff"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ) : null}
    </div>
  )
}

function estimasiTinggiEkspansi(spec: DemoSpec): number {
  switch (spec.field.tipe) {
    case 'select':
      return (spec.opsiSelect?.length ?? 2) * 32 + 20
    case 'group':
      return 160
    case 'image':
      return 152
    default:
      return 0
  }
}

export function PaletteHoverPreview({
  target,
}: {
  target: HoverPreviewTarget | null
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [posisi, setPosisi] = useState<{ top: number; left: number } | null>(
    null,
  )

  // Memoize spec agar pembaruan posisi dari ResizeObserver tidak me-reset siklus animasi di AnimasiFieldStage.
  const spec = useMemo(() => {
    if (!target) return null
    return target.kind === 'palette'
      ? buatSpecPalette(target.item.tipe)
      : buatSpecTemplate(target.template)
  }, [target])

  useLayoutEffect(() => {
    if (!target || !spec) {
      setPosisi(null)
      return
    }
    const el = cardRef.current
    if (!el) return

    const margin = 12
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    // Cadangkan ruang ekspansi animasi (dropdown/baris/foto) dan pertahankan tinggi tertinggi agar popup tidak terpotong atau melompat naik-turun.
    let tinggiMaks =
      el.offsetHeight + (reducedMotion ? 0 : estimasiTinggiEkspansi(spec))

    const hitungPosisi = () => {
      tinggiMaks = Math.max(tinggiMaks, el.offsetHeight)
      const lebarKartu = el.offsetWidth || 336
      const top = Math.min(
        Math.max(margin, target.rect.top - 10),
        Math.max(margin, window.innerHeight - tinggiMaks - margin),
      )
      const left = Math.min(
        target.rect.right + 10,
        Math.max(margin, window.innerWidth - lebarKartu - margin),
      )
      setPosisi((prev) =>
        prev && prev.top === top && prev.left === left ? prev : { top, left },
      )
    }

    hitungPosisi()

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(hitungPosisi)
        : null
    observer?.observe(el)
    window.addEventListener('resize', hitungPosisi)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', hitungPosisi)
    }
  }, [target, spec])

  if (!target || !spec || typeof document === 'undefined') return null

  const targetKey =
    target.kind === 'palette'
      ? `palette-${target.item.tipe}`
      : `template-${target.template.id}`

  return createPortal(
    <div
      ref={cardRef}
      role="tooltip"
      className="preview-popover-enter pointer-events-none fixed z-50 max-h-[calc(100dvh-24px)] w-84 select-none overflow-hidden rounded-xl border border-line bg-surface p-3.5 shadow-elev max-md:hidden"
      style={{
        top: posisi?.top ?? target.rect.top,
        left: posisi?.left ?? target.rect.right + 10,
        visibility: posisi ? 'visible' : 'hidden',
      }}
    >
      <AnimasiFieldStage key={targetKey} spec={spec} />

      {spec.sisaOpsi > 0 ? (
        <p className="mt-2 text-xs text-muted">
          +{spec.sisaOpsi} pilihan lainnya
        </p>
      ) : null}

      {spec.subteks ? (
        <p className="mt-2.5 border-t border-line pt-2 text-xs text-muted">
          {spec.subteks}
        </p>
      ) : null}
    </div>,
    document.body,
  )
}
