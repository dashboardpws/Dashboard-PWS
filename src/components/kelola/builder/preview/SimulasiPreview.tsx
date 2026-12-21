import { useCallback, useEffect, useMemo, useState } from 'react'
import { RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { PageHeader, SectionCard } from '@/components/ui'
import { PeringatanBox } from '@/components/shared'
import {
  OverlayChip,
  OverlayFullscreen,
} from '@/components/ui/OverlayFullscreen'
import { DynamicField } from '@/components/survey/DynamicField'
import { terapkanAutofill } from '@/lib/form-builder/engine'
import type { FieldRuntime } from '@/lib/server/survey/form-runtime.server'
import type { DraftFormDocument } from '@/components/kelola/builder/types'
import { draftKeRuntime } from './draft-ke-runtime'

export interface SimulasiPreviewProps {
  isOpen: boolean
  document: DraftFormDocument | null
  onClose: () => void
}

type IsianSimulasi = Record<string, unknown>

const KUNCI_SIMPANAN = 'simulasiIsianByForm'

function useIsianPerForm(formVersionId: string | null): {
  isian: IsianSimulasi
  setIsian: (isian: IsianSimulasi) => void
} {
  const [isian, setIsianState] = useState<IsianSimulasi>({})

  useEffect(() => {
    if (!formVersionId || typeof window === 'undefined') {
      setIsianState({})
      return
    }
    try {
      const mentah = window.sessionStorage.getItem(KUNCI_SIMPANAN)
      if (!mentah) return
      const semua = JSON.parse(mentah) as Record<string, IsianSimulasi>
      setIsianState(semua[formVersionId] ?? {})
    } catch {
      setIsianState({})
    }
  }, [formVersionId])

  const setIsian = useMemo(
    () => (berikut: IsianSimulasi) => {
      setIsianState(berikut)
      if (!formVersionId || typeof window === 'undefined') return
      try {
        const mentah = window.sessionStorage.getItem(KUNCI_SIMPANAN)
        const semua: Record<string, IsianSimulasi> = mentah
          ? (JSON.parse(mentah) as Record<string, IsianSimulasi>)
          : {}
        semua[formVersionId] = berikut
        window.sessionStorage.setItem(KUNCI_SIMPANAN, JSON.stringify(semua))
      } catch {}
    },
    [formVersionId],
  )

  return { isian, setIsian }
}

function terisi(nilai: unknown): boolean {
  if (nilai === null || nilai === undefined) return false
  if (typeof nilai === 'string') return nilai.trim() !== ''
  if (Array.isArray(nilai)) return nilai.length > 0
  return true
}

export function SimulasiPreview({
  isOpen,
  document,
  onClose,
}: SimulasiPreviewProps) {
  const { isian, setIsian } = useIsianPerForm(
    isOpen ? (document?.formVersionId ?? null) : null,
  )

  const definisi = useMemo(
    () => (document ? draftKeRuntime(document) : null),
    [document],
  )

  const setNilai = useCallback(
    (clientId: string, value: unknown) => {
      setIsian({ ...isian, [clientId]: value })
    },
    [isian, setIsian],
  )

  const reset = useCallback(() => setIsian({}), [setIsian])

  const semuaField = useMemo(
    () => [
      ...(definisi?.sections.flatMap((s) => s.fields) ?? []),
      ...(definisi?.fieldYatim ?? []),
    ],
    [definisi],
  )

  const wajibTerisi = semuaField.filter(
    (f) => f.wajib && terisi(isian[f.id]),
  ).length
  const jumlahWajib = semuaField.filter((f) => f.wajib).length

  if (!isOpen) return null

  const sections = definisi?.sections ?? []
  const fieldYatim = definisi?.fieldYatim ?? []

  const barisField = (field: FieldRuntime) => (
    <div key={field.id} className="grid gap-1.5">
      <DynamicField
        field={field}
        value={isian[field.id]}
        onChange={(v) => setNilai(field.id, v)}
        onWargaDipilih={(row, nilai) => {
          const answers = { ...isian, [field.id]: nilai }
          const hasil = terapkanAutofill({
            answers,
            rules: document?.rulesAutofill ?? [],
            konteks: { wargaTerpilih: { ...row } },
            triggerFieldId: field.id,
          })
          setIsian(hasil.changed ? hasil.answersBaru : answers)
        }}
      />
    </div>
  )

  return (
    <OverlayFullscreen
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Simulasi pengisian form"
      headerLeft={
        <>
          <span className="text-sm font-semibold text-ink">Simulasi</span>
          <OverlayChip>Isian lokal · tidak disimpan</OverlayChip>
        </>
      }
      headerRight={
        <>
          <span className="text-xs text-muted">
            {sections.length} section · {semuaField.length} pertanyaan
            {jumlahWajib > 0
              ? ` · wajib terisi ${wajibTerisi}/${jumlahWajib}`
              : ''}
          </span>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="w-4 h-4" /> Kosongkan
          </Button>
          <Button size="sm" variant="default" onClick={onClose}>
            <X className="w-4 h-4" /> Tutup
          </Button>
        </>
      }
    >
      <PageHeader
        title="Simulasi pengisian"
        description="Isi form di bawah seperti yang akan dilakukan petugas, untuk membaca dan mencoba alurnya. Semua isian di layar ini hanya disimpan di tab ini dan hilang saat ditutup — tidak masuk database, dan tidak menjawab pertanyaan wajib yang kosong. Kalau mau menyimpan perubahan pertanyaan, tutup dulu layar ini lalu tekan Build."
      />

      {fieldYatim.length > 0 ? (
        <PeringatanBox className="mt-3">
          {fieldYatim.length} pertanyaan tidak punya section, jadi tidak punya
          tempat di form yang akan tayang. Pindahkan ke section dulu.
        </PeringatanBox>
      ) : null}

      {sections.length === 0 ? (
        <SectionCard title="Belum ada section aktif">
          <p className="text-[12.5px] text-muted">
            Tidak ada section aktif untuk disimulasikan. Section yang dimatikan
            tidak ikut di sini — memang tidak akan tampil saat form diisi.
          </p>
        </SectionCard>
      ) : null}

      {sections.map((section, index) => (
        <SectionCard
          key={section.id}
          title={
            <span>
              {index + 1}. {section.nama}
            </span>
          }
          sub={section.deskripsi}
          bodyClassName="grid gap-3.5 sm:grid-cols-2 max-md:grid-cols-1"
        >
          {section.fields.map((field) => barisField(field))}
        </SectionCard>
      ))}

      {fieldYatim.length > 0 ? (
        <SectionCard
          title="Tidak bisa tayang"
          sub="Pertanyaan ini aktif, tapi section-nya tidak ada di draft."
          bodyClassName="grid gap-3.5 sm:grid-cols-2 max-md:grid-cols-1"
        >
          {fieldYatim.map((field) => barisField(field))}
        </SectionCard>
      ) : null}
    </OverlayFullscreen>
  )
}
