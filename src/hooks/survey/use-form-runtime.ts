import { useCallback, useEffect, useMemo, useState } from 'react'
import { simpanFormulir, cariSasaranWarga } from '@/lib/api/server-fns'
import { PREFIX_FOTO_FORM } from '@/lib/constants'
import { uploadFotoDataUrl } from '@/lib/upload-foto'
import { daftarFotoJawaban } from '@/lib/survey/foto-jawaban'
import type { FotoJawaban } from '@/lib/survey/foto-jawaban'
import { hariIni, pesanError } from '@/lib/utils'
import type {
  DefinisiRuntime,
  FieldRuntime,
  HasilSimpanFormulir,
  SectionRuntime,
} from '@/lib/server/survey/form-runtime.server'
import type { SasaranSuggestion } from '@/lib/kunjungan-rumah/sasaran/warga-row'
import { usePetugasOpsi } from '@/hooks/petugas/use-petugas-opsi'
import {
  terapkanAutofill,
  evaluasiVisibilitas,
} from '@/lib/form-builder/engine'
import type {
  RuleAutofill,
  RuleVisibilitas,
} from '@/lib/form-builder/engine/types'
import {
  deleteNestedValue,
  getNestedValue,
  setNestedValue,
} from '@/lib/form-builder/engine/nested'

const MIN_KETIK_WARGA = 3
const DEBOUNCE_WARGA_MS = 300

const PETUGAS_KOSONG = ''
const WARGA_KOSONG = ''
const CARI_KOSONG = ''
const SARAN_KOSONG: SasaranSuggestion[] = []
const ANSWER_KOSONG: Record<string, unknown> = {}
const SECTION_KOSONG: SectionRuntime[] = []

export function nilaiKosong(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}

function hitungKosong(
  fields: readonly FieldRuntime[],
  answers: Record<string, unknown>,
): number {
  let kosong = 0
  for (const field of fields) {
    if (nilaiKosong(answers[field.id])) kosong += 1
  }
  return kosong
}

export interface UseFormRuntimeParams {
  formVersionId: string
  definisi: DefinisiRuntime
  onSaved?: (hasil: HasilSimpanFormulir) => void
  rulesAutofill?: RuleAutofill[]
  rulesVisibilitas?: RuleVisibilitas[]
}

export function useFormRuntime({
  formVersionId,
  definisi,
  onSaved,
  rulesAutofill = [],
  rulesVisibilitas = [],
}: UseFormRuntimeParams) {
  const { form, sections, version } = definisi
  const subjekWargaWajib = form.subjekWargaWajib

  const [answers, setAnswers] = useState<Record<string, unknown>>(ANSWER_KOSONG)
  const [petugasId, setPetugasId] = useState<string>(PETUGAS_KOSONG)
  const [wargaNik, setWargaNik] = useState<string>(WARGA_KOSONG)
  const [warga, setWarga] = useState<SasaranSuggestion | null>(null)
  const [tanggal, setTanggal] = useState<string>(() => hariIni())
  const [cariWarga, setCariWarga] = useState<string>(CARI_KOSONG)
  const [saranWarga, setSaranWarga] =
    useState<SasaranSuggestion[]>(SARAN_KOSONG)
  const [mencariWarga, setMencariWarga] = useState(false)
  const [saranError, setSaranError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<HasilSimpanFormulir | null>(null)
  const [percobaanKirim, setPercobaanKirim] = useState(false)

  const petugas = usePetugasOpsi()

  const allFields = useMemo(
    () => sections.flatMap((section) => section.fields),
    [sections],
  )

  const terkirim = useMemo(() => {
    const peta = new Map<string, unknown>()
    for (const field of allFields) {
      const value = getNestedValue(answers, field.id)
      if (value !== undefined && !nilaiKosong(value)) peta.set(field.id, value)
    }
    return peta
  }, [allFields, answers])

  const visibleSectionsBase = useMemo<SectionRuntime[]>(() => {
    if (sections.length === 0) return SECTION_KOSONG
    const hasil = sections
      .map((section) => ({
        ...section,
        fields: section.fields.filter((f) => f.aktif),
      }))
      .filter((section) => section.fields.length > 0)
    return hasil.length === 0 ? SECTION_KOSONG : hasil
  }, [sections])

  const vis = useMemo(() => {
    if (!rulesVisibilitas.length) {
      return {
        fieldAktif: new Set(allFields.map((f) => f.id)),
        sectionAktif: new Set(sections.map((s) => s.id)),
        toClearField: new Set<string>(),
        toClearSection: new Set<string>(),
      }
    }
    return evaluasiVisibilitas({
      answers,
      rules: rulesVisibilitas,
      allFieldIds: allFields.map((f) => f.id),
      allSectionIds: sections.map((s) => s.id),
    })
  }, [answers, rulesVisibilitas, allFields, sections])

  useEffect(() => {
    if (vis.toClearField.size === 0 && vis.toClearSection.size === 0) return
    setAnswers((prev) => {
      let next = prev
      for (const fid of vis.toClearField) {
        next = deleteNestedValue(next, fid)
      }
      if (vis.toClearSection.size > 0) {
        for (const sec of sections) {
          if (vis.toClearSection.has(sec.id)) {
            for (const f of sec.fields) {
              next = deleteNestedValue(next, f.id)
            }
          }
        }
      }
      return next
    })
  }, [vis.toClearField, vis.toClearSection, sections])

  const visibleSections = useMemo<SectionRuntime[]>(() => {
    if (!rulesVisibilitas.length) return visibleSectionsBase
    const filtered = sections
      .filter((s) => vis.sectionAktif.has(s.id))
      .map((s) => ({
        ...s,
        fields: s.fields.filter((f) => vis.fieldAktif.has(f.id) && f.aktif),
      }))
      .filter((section) => section.fields.length > 0)
    return filtered.length === 0 ? SECTION_KOSONG : filtered
  }, [sections, vis, rulesVisibilitas, visibleSectionsBase])

  const fieldsWajib = useMemo(
    () => allFields.filter((f) => f.wajib && vis.fieldAktif.has(f.id)),
    [allFields, vis.fieldAktif],
  )

  const kosongWajib = useMemo(
    () => hitungKosong(fieldsWajib, answers),
    [fieldsWajib, answers],
  )

  const firstMissingRequiredId = useMemo(() => {
    for (const field of fieldsWajib) {
      if (nilaiKosong(getNestedValue(answers, field.id))) return field.id
    }
    return null
  }, [fieldsWajib, answers])

  const fillPercent =
    fieldsWajib.length === 0
      ? 100
      : Math.round(
          ((fieldsWajib.length - kosongWajib) / fieldsWajib.length) * 100,
        )

  const setAnswer = useCallback((fieldId: string, value: unknown) => {
    setAnswers((prev) => setNestedValue(prev, fieldId, value))
  }, [])

  useEffect(() => {
    const q = cariWarga.trim()
    if (q.length < MIN_KETIK_WARGA) {
      setSaranWarga(SARAN_KOSONG)
      setSaranError(null)
      return
    }
    let hidup = true
    setMencariWarga(true)
    const timer = setTimeout(() => {
      void cariSasaranWarga({ data: { q } })
        .then((rows) => {
          if (!hidup) return
          setSaranWarga(rows)
          setSaranError(null)
        })
        .catch((err: unknown) => {
          if (!hidup) return
          setSaranWarga(SARAN_KOSONG)
          setSaranError(pesanError(err, 'Gagal mencari warga di Data Sasaran.'))
        })
        .finally(() => {
          if (hidup) setMencariWarga(false)
        })
    }, DEBOUNCE_WARGA_MS)
    return () => {
      hidup = false
      clearTimeout(timer)
    }
  }, [cariWarga])

  const pilihWarga = useCallback(
    (row: SasaranSuggestion) => {
      setWargaNik(row.nik)
      setWarga(row)
      setCariWarga(CARI_KOSONG)
      setSaranWarga(SARAN_KOSONG)

      const fieldGroupAnggota = allFields.find(
        (field) => field.tipe === 'group' && /anggota/i.test(field.nama),
      )
      const nilaiAnggota = fieldGroupAnggota
        ? getNestedValue(answers, fieldGroupAnggota.id)
        : undefined
      const hasil = terapkanAutofill({
        answers,
        rules: rulesAutofill,
        konteks: {
          wargaTerpilih: { ...row },
          anggotaKeluarga: Array.isArray(nilaiAnggota)
            ? (nilaiAnggota as Array<Record<string, unknown>>)
            : [],
          riwayat: [],
        },
      })
      if (hasil.changed) setAnswers(hasil.answersBaru)
    },
    [allFields, answers, rulesAutofill],
  )

  const autofillDariField = useCallback(
    (triggerFieldId: string, row: SasaranSuggestion) => {
      setAnswers((prev) => {
        const hasil = terapkanAutofill({
          answers: prev,
          rules: rulesAutofill,
          konteks: {
            wargaTerpilih: { ...row },
            riwayat: [],
          },
          triggerFieldId,
        })
        return hasil.changed ? hasil.answersBaru : prev
      })
    },
    [rulesAutofill],
  )

  const ketikWargaNik = useCallback((nik: string) => {
    setWargaNik(nik)
    setWarga(null)
  }, [])

  const jawaban = useMemo(
    () =>
      [...terkirim.entries()].map(([fieldId, value]) => ({ fieldId, value })),
    [terkirim],
  )

  const submit = useCallback(async (): Promise<HasilSimpanFormulir | null> => {
    setPercobaanKirim(true)
    if (petugasId.trim() === '') {
      setError(
        'Pilih petugas pencatat dulu. Nama petugas ikut tersimpan di database.',
      )
      return null
    }
    if (subjekWargaWajib && wargaNik.trim() === '') {
      setError(
        'Form ini wajib menunjuk satu warga. Pilih warga dari Data Sasaran dulu.',
      )
      return null
    }
    if (nilaiKosong(tanggal)) {
      setError('Tanggal isian wajib diisi.')
      return null
    }

    setSaving(true)
    setError(null)

    // Unggah saat submit agar batal isi tidak meninggalkan objek Storage yatim;
    // simpan path ke state agar retry tidak unggah ulang, dan pertahankan dataUrl untuk pratinjau.
    const tipePerField = new Map(allFields.map((f) => [f.id, f.tipe]))
    const jawabanState = new Map<string, unknown>()

    try {
      const jawabanSimpan: typeof jawaban = []
      for (const item of jawaban) {
        if (tipePerField.get(item.fieldId) !== 'image') {
          jawabanSimpan.push(item)
          continue
        }
        const fotoAwal = daftarFotoJawaban(item.value)
        const fotoPath: Array<FotoJawaban & { path: string }> = []
        for (const foto of fotoAwal) {
          const path =
            foto.path ??
            (foto.dataUrl
              ? await uploadFotoDataUrl(foto.dataUrl, PREFIX_FOTO_FORM)
              : '')
          if (!path) {
            throw new Error('Ada foto yang belum selesai disiapkan.')
          }
          fotoPath.push({ ...foto, path })
        }

        if (fotoPath.some((foto, i) => foto.path !== fotoAwal[i]?.path)) {
          jawabanState.set(item.fieldId, fotoPath)
        }
        jawabanSimpan.push({
          fieldId: item.fieldId,
          value: fotoPath.map(({ name, path }) => ({ name, path })),
        })
      }

      const hasil = await simpanFormulir({
        data: {
          formVersionId,
          petugasId,
          wargaNik: subjekWargaWajib ? wargaNik : null,
          tanggal,
          jawaban: jawabanSimpan,
        },
      })
      setSaved(hasil)
      onSaved?.(hasil)
      return hasil
    } catch (err) {
      setError(pesanError(err, 'Gagal menyimpan isian form. Coba lagi.'))
      return null
    } finally {
      // Jalankan di finally agar path foto yang sudah terunggah tetap tersimpan saat retry setelah galat.
      if (jawabanState.size > 0) {
        setAnswers((prev) => ({ ...prev, ...Object.fromEntries(jawabanState) }))
      }
      setSaving(false)
    }
  }, [
    formVersionId,
    petugasId,
    subjekWargaWajib,
    wargaNik,
    tanggal,
    jawaban,
    allFields,
    onSaved,
  ])

  const reset = useCallback(() => {
    setAnswers(ANSWER_KOSONG)
    setPetugasId(PETUGAS_KOSONG)
    setWargaNik(WARGA_KOSONG)
    setWarga(null)
    setCariWarga(CARI_KOSONG)
    setSaranWarga(SARAN_KOSONG)
    setSaranError(null)
    setTanggal(hariIni())
    setError(null)
    setSaved(null)
    setPercobaanKirim(false)
  }, [])

  return {
    form,
    version,
    sections,
    answers,
    setAnswer,
    visibleSections,
    fieldsWajib,
    firstMissingRequiredId,
    kosongWajib,
    fillPercent,
    percobaanKirim,
    petugasId,
    setPetugasId,
    petugasOpsi: petugas.petugasOpsi,
    petugasLoading: petugas.loading,
    petugasError: petugas.error,
    subjekWargaWajib,
    wargaNik,
    ketikWargaNik,
    warga,
    pilihWarga,
    autofillDariField,
    cariWarga,
    setCariWarga,
    saranWarga,
    mencariWarga,
    saranError,
    tanggal,
    setTanggal,
    submit,
    saving,
    error,
    saved,
    reset,
  }
}
