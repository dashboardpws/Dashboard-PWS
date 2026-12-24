import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { useIsMobile } from '@/hooks/use-media-query'
import { DokumentasiPanel } from '@/components/shared/DokumentasiPanel'
import { SuccessPanel } from '@/components/shared/SuccessPanel'
import { SectionCard } from '@/components/ui/SectionCard'
import { Stepper } from '@/components/ui/Stepper'
import type { Step } from '@/components/ui/Stepper'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { ButtonLink, SaveBar } from '@/components/ui'
import { useToast } from '@/providers/toast'
import { useKunjunganRumahForm } from '@/hooks/kunjungan-rumah/use-kunjungan-rumah-form'
import type { KunjunganRumahRecord } from '@/lib/kunjungan-rumah/types'
import type { KunjunganRumahSectionTemplate } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'
import { KeluargaInfoSection } from './KeluargaInfoSection'
import { AnggotaSection } from './AnggotaSection'
import { SanitasiSection } from './SanitasiSection'
import { SasaranListSection } from './SasaranListSection'
import { MasalahSection } from './MasalahSection'
import { HasilSection } from './HasilSection'
import { GenericSection } from './GenericSection'
import { HistorySection } from './HistorySection'
import { usePrioritas } from '@/hooks/prioritas/use-prioritas'
import { useFasilitas } from '@/hooks/faskes/use-fasilitas'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth'

interface Props {
  record?: KunjunganRumahRecord | null
}

interface SectionBlock {
  key: string
  sections: KunjunganRumahSectionTemplate[]
}

function buildBlocks(
  sections: KunjunganRumahSectionTemplate[],
  sasaranOrder: number,
): SectionBlock[] {
  const visible = sections
    .filter((s) => s.active && s.kind !== 'penyimpanan' && s.kind !== 'sasaran')
    .sort((a, b) => a.order - b.order)

  const blocks: SectionBlock[] = []
  let sasaranDisisipkan = false

  for (const section of visible) {
    if (
      !sasaranDisisipkan &&
      (section.order > sasaranOrder ||
        section.kind === 'masalah' ||
        section.kind === 'hasil')
    ) {
      blocks.push({ key: 'sasaran', sections: [] })
      sasaranDisisipkan = true
    }

    const key =
      section.kind === 'keluarga' ||
      section.kind === 'anggota' ||
      section.kind === 'sanitasi'
        ? 'data-keluarga'
        : section.kind === 'masalah' || section.kind === 'hasil'
          ? 'hasil'
          : `generik:${section.name}`

    const last = blocks[blocks.length - 1]
    if (last?.key === key) last.sections.push(section)
    else blocks.push({ key, sections: [section] })
  }

  if (!sasaranDisisipkan) blocks.push({ key: 'sasaran', sections: [] })
  return blocks
}

export function KunjunganRumahFormScene({ record }: Props) {
  const { user } = useAuth()
  const { prioritas } = usePrioritas()
  const { opsi: opsiFasilitas } = useFasilitas()
  const {
    templates,
    handleWargaSelected,
    state,
    dispatch,
    records,
    recordsLoading,
    recordsError,
    fillPercent,
    bahaCount,
    stepState,
    handleSubmit,
    reset,
    removeRecord,
    addFotos,
    setFotoCaption,
    removeFoto,
    fotoUploading,
    saving,
  } = useKunjunganRumahForm({ record })
  const toast = useToast()
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const editMode = Boolean(record)
  const [saved, setSaved] = useState<KunjunganRumahRecord | null>(null)
  const [fotoErr, setFotoErr] = useState('')
  const [mobileStep, setMobileStep] = useState(0)

  useEffect(() => {
    const kelurahan = user?.isAdmin ? null : user?.wilayah?.kelurahan
    if (kelurahan && state.info.kelurahan !== kelurahan)
      dispatch({ type: 'SET_FIELD', key: 'kelurahan', value: kelurahan })
  }, [dispatch, state.info.kelurahan, user])

  const handleFiles = async (files: File[]) => {
    const { added, skipped } = await addFotos(files)
    if (skipped > 0) {
      const msg = `${skipped} berkas dilewati (bukan foto, lebih dari 2 MB, atau melebihi batas 6 foto).`
      setFotoErr(added === 0 ? msg : `${added} foto ditambah. ${msg}`)
      toast(msg)
    } else {
      setFotoErr('')
    }
  }

  const steps: Step[] = [
    { label: 'Data Keluarga', state: stepState[0] ?? 'todo' },
    { label: 'Pemeriksaan Sasaran', state: stepState[1] ?? 'todo' },
    { label: 'Hasil & Tindak Lanjut', state: stepState[2] ?? 'todo' },
  ]

  const onSubmit = () => {
    void handleSubmit().then((hasil) => {
      if (hasil.status === 'unchanged') {
        goCreate()
        return
      }
      if (hasil.status !== 'saved') return
      if (editMode) {
        goCreate()
        return
      }
      setSaved(hasil.record)
    })
  }

  const goCreate = () => {
    navigate({ to: '/kunjungan-rumah' })
  }

  const handleNext = () => {
    reset()
    setSaved(null)
    setFotoErr('')
    if (typeof window !== 'undefined')
      window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = (id: string) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Hapus catatan kunjungan rumah ini?')
    )
      return
    void removeRecord(id)
      .then(() => {
        toast('Catatan kunjungan rumah dihapus.')
        if (editMode && id === record?.id) goCreate()
      })
      .catch(() => toast('Gagal menghapus. Coba lagi.'))
  }

  const blocks = buildBlocks(templates.sections, templates.sasaranOrder)
  const sasaranIndex = Math.max(
    0,
    blocks.findIndex((block) => block.key === 'sasaran'),
  )
  const sasaranBlock = blocks[sasaranIndex]
  const mobileStages = [
    blocks.slice(0, sasaranIndex),
    sasaranBlock ? [sasaranBlock] : [],
    blocks.slice(sasaranIndex + 1),
  ]
  const mobileStageTitles = [
    'Data Keluarga',
    'Pemeriksaan Sasaran',
    'Hasil & Tindak Lanjut',
    'Foto & Simpan',
  ]

  const blokRef = useRef({ blocks, sasaranIndex })
  blokRef.current = { blocks, sasaranIndex }

  const kunciInvalidPertama = Object.keys(state.invalid)[0]
  useEffect(() => {
    if (!kunciInvalidPertama || typeof document === 'undefined') return
    let tahap = 0
    if (
      kunciInvalidPertama === 'hasil' ||
      kunciInvalidPertama === 'jadwal' ||
      kunciInvalidPertama === 'petugasId' ||
      kunciInvalidPertama === 'ttd' ||
      kunciInvalidPertama === 'masalahRequired' ||
      kunciInvalidPertama.startsWith('masalah:')
    )
      tahap = 2
    else if (
      kunciInvalidPertama === 'penilaian' ||
      state.penilaian.some((p) => kunciInvalidPertama.startsWith(`${p.id}:`))
    )
      tahap = 1
    else if (kunciInvalidPertama.includes('::')) {
      const namaSection = kunciInvalidPertama.split('::')[0]
      const { blocks: blokSekarang, sasaranIndex: indeksSasaran } =
        blokRef.current
      const indeks = blokSekarang.findIndex((block) =>
        block.sections.some((s) => s.name === namaSection),
      )
      if (indeks >= 0)
        tahap = indeks < indeksSasaran ? 0 : indeks === indeksSasaran ? 1 : 2
    }

    if (isMobile && tahap !== mobileStep) {
      setMobileStep(tahap)
      return
    }
    const sasaran =
      document.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      document.getElementById(`kr-tahap-${tahap}`)
    sasaran?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [state.invalid, kunciInvalidPertama, isMobile, mobileStep])

  const pindahTahap = (tahap: number) => {
    setMobileStep(tahap)
    if (typeof window !== 'undefined')
      window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleReset = () => {
    reset()
    setMobileStep(0)
    setFotoErr('')
  }

  return (
    <AppShell>
      <div data-tour="kunjungan-rumah-header">
        <PageHeader
          title={editMode ? 'Ubah Kunjungan Rumah' : 'Kunjungan Rumah'}
          actions={
            !isMobile ? (
              <span className="num text-sm font-medium text-muted">
                Kelengkapan:{' '}
                <strong className="font-semibold text-ink-strong">
                  {fillPercent}%
                </strong>
              </span>
            ) : undefined
          }
        />
        {!isMobile ? (
          <>
            <Stepper steps={steps} />
            <ProgressBar value={fillPercent} size="sm" className="mt-3" />
          </>
        ) : null}
      </div>

      {isMobile ? (
        <div className="mt-4 rounded-[8px] border border-line bg-surface p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="num text-xs font-medium text-muted">
              Langkah {mobileStep + 1} dari {mobileStageTitles.length}
            </span>
            <span className="num text-xs font-semibold text-[var(--color-accent-ink)]">
              {fillPercent}% terisi
            </span>
          </div>
          <div className="mt-1 text-base font-semibold text-ink-strong">
            {mobileStageTitles[mobileStep]}
          </div>
          <div className="mt-3 grid grid-cols-4 divide-x divide-line overflow-hidden rounded-[6px] border border-control bg-surface">
            {mobileStageTitles.map((title, index) => {
              const aktif = index === mobileStep
              const selesai = index < mobileStep
              return (
                <button
                  key={title}
                  type="button"
                  onClick={() => pindahTahap(index)}
                  aria-label={`Langkah ${index + 1}: ${title}`}
                  aria-current={aktif ? 'step' : undefined}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-center justify-center gap-1 text-sm font-semibold transition-colors duration-180',
                    aktif && 'bg-accent text-on-accent',
                    selesai && 'bg-accent-light text-[var(--color-accent-ink)]',
                    !aktif && !selesai && 'bg-surface text-muted',
                  )}
                >
                  {selesai ? (
                    <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    <span className="num">{index + 1}</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {blocks.map((block, index) => {
        const tahapBlock =
          index < sasaranIndex ? 0 : index === sasaranIndex ? 1 : 2
        const anchorTahap =
          index === 0 || index === sasaranIndex || index === sasaranIndex + 1
            ? `kr-tahap-${tahapBlock}`
            : undefined
        const konten = (() => {
          if (
            isMobile &&
            (mobileStep === 3 || !mobileStages[mobileStep]?.includes(block))
          )
            return null

          if (block.key === 'data-keluarga') {
            return (
              <SectionCard key={block.key} title="1. Data Keluarga & Anggota">
                {block.sections.map((section) => {
                  if (section.kind === 'keluarga')
                    return (
                      <KeluargaInfoSection
                        key={section.name}
                        state={state}
                        templates={templates}
                        dispatch={dispatch}
                        onWargaSelected={handleWargaSelected}
                        fasilitas={opsiFasilitas}
                        wilayah={
                          user?.isAdmin ? undefined : user?.wilayah?.kelurahan
                        }
                      />
                    )
                  if (section.kind === 'anggota')
                    return (
                      <AnggotaSection
                        key={section.name}
                        state={state}
                        templates={templates}
                        dispatch={dispatch}
                      />
                    )
                  return (
                    <SanitasiSection
                      key={section.name}
                      state={state}
                      templates={templates}
                      dispatch={dispatch}
                    />
                  )
                })}
              </SectionCard>
            )
          }

          if (block.key === 'sasaran') {
            return (
              <SectionCard
                key={block.key}
                title="2. Pemeriksaan Sasaran"
                actions={
                  <span className="num text-sm font-medium text-muted">
                    {state.penilaian.length} sasaran · {bahaCount} tanda bahaya
                  </span>
                }
              >
                <SasaranListSection
                  state={state}
                  templates={templates}
                  dispatch={dispatch}
                  bahaCount={bahaCount}
                  prioritas={prioritas}
                />
              </SectionCard>
            )
          }

          if (block.key === 'hasil') {
            return (
              <SectionCard key={block.key} title="3. Hasil & Tindak Lanjut">
                {block.sections.map((section) =>
                  section.kind === 'masalah' ? (
                    <MasalahSection
                      key={section.name}
                      state={state}
                      templates={templates}
                      dispatch={dispatch}
                    />
                  ) : (
                    <HasilSection
                      key={section.name}
                      state={state}
                      templates={templates}
                      dispatch={dispatch}
                    />
                  ),
                )}
              </SectionCard>
            )
          }

          const section = block.sections[0]
          if (!section) return null
          return (
            <SectionCard
              key={block.key}
              title={section.label || section.name}
              sub={section.description || undefined}
            >
              <GenericSection
                section={section}
                state={state}
                dispatch={dispatch}
              />
            </SectionCard>
          )
        })()
        return (
          <div key={block.key} id={anchorTahap}>
            {konten}
          </div>
        )
      })}

      {!isMobile || mobileStep === 3 ? (
        <>
          <div id="kr-tahap-3">
            <SectionCard
              title="4. Foto Dokumentasi"
              sub="Opsional, maks. 6 foto."
            >
              <DokumentasiPanel
                fotos={state.fotos.map((f) => ({
                  url: f.fileUrl ?? f.dataUrl ?? '',
                  cap: f.caption,
                }))}
                onAddFiles={(files) => void handleFiles(files)}
                onSetCaption={setFotoCaption}
                onRemoveFoto={removeFoto}
                title={`Foto (${state.fotos.length}/6)`}
              />
              {fotoUploading ? (
                <span className="mt-2 block text-sm font-medium text-muted">
                  Mengompres foto…
                </span>
              ) : null}
              {fotoErr ? (
                <span className="mt-2 block text-sm font-medium text-danger">
                  {fotoErr}
                </span>
              ) : null}
            </SectionCard>
          </div>

          {!isMobile ? (
            <div className="mt-6 rounded-[8px] border border-line bg-surface p-4">
              <SaveBar
                onReset={handleReset}
                onSubmit={onSubmit}
                disabled={fotoUploading || saving}
                loading={saving}
                submitLabel={saving ? 'Menyimpan...' : 'Simpan Kunjungan Rumah'}
              />
            </div>
          ) : null}
        </>
      ) : null}

      {isMobile ? (
        <div className="sticky bottom-16 z-10 -mx-4 mt-5 flex gap-2.5 border-t border-line bg-surface px-4 py-3">
          {mobileStep > 0 ? (
            <Button
              variant="default"
              className="flex-1"
              onClick={() => pindahTahap(mobileStep - 1)}
            >
              Kembali
            </Button>
          ) : null}
          {mobileStep < 3 ? (
            <Button
              variant="primary"
              className="ml-auto flex-1"
              onClick={() => pindahTahap(mobileStep + 1)}
            >
              Lanjut
            </Button>
          ) : (
            <>
              <Button
                variant="default"
                className="flex-1"
                onClick={handleReset}
                disabled={fotoUploading || saving}
              >
                Reset
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={onSubmit}
                disabled={fotoUploading || saving}
                loading={saving}
              >
                {saving ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </>
          )}
        </div>
      ) : null}

      {saved ? (
        <SuccessPanel
          title={`Kunjungan ${saved.info.namaKK || 'keluarga'} tersimpan.`}
          message={`${saved.penilaian.length} pemeriksaan sasaran · ${saved.masalah.length} masalah tercatat.`}
        >
          <Button variant="primary" onClick={handleNext}>
            Catat keluarga berikutnya
          </Button>
          <ButtonLink
            to="/laporan"
            search={{ section: 'sasaran' }}
            variant="default"
          >
            Lihat Data Sasaran
          </ButtonLink>
        </SuccessPanel>
      ) : null}

      <SectionCard
        title="Riwayat Kunjungan Rumah"
        sub={recordsLoading ? 'Memuat riwayat…' : (recordsError ?? undefined)}
      >
        <HistorySection
          records={records}
          templates={templates}
          onDelete={handleDelete}
          prioritas={prioritas}
        />
      </SectionCard>
    </AppShell>
  )
}
