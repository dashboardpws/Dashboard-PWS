import { useState, useEffect } from 'react'
import { AdminModal } from './AdminModal'
import { HapusFormDialog } from './HapusFormDialog'
import { HapusDraftDialog } from './HapusDraftDialog'
import { FormBuilderWorkspace } from '@/components/kelola/builder/FormBuilderWorkspace'
import {
  Button,
  EmptyState,
  Input,
  StatusBadge,
  Textarea,
  Card,
  CardHeader,
} from '@/components/ui'
import { useToast } from '@/providers/toast'
import { useFormBuilder } from '@/hooks/kelola/use-form-builder'
import { useFormBuilderDraft } from '@/hooks/kelola/use-form-builder-draft'
import { Loader } from '@mantine/core'
import { useNavigate } from '@tanstack/react-router'
import { Check, Trash2 } from 'lucide-react'

export interface FormBuilderSectionProps {
  mode?: 'list' | 'editor'
  selectedFormId?: number
}

const LABEL_STATUS: Record<string, string> = {
  draft: 'Draft',
  published: 'Aktif',
  archived: 'Diarsipkan',
}

export function FormBuilderSection({
  mode = 'list',
  selectedFormId,
}: FormBuilderSectionProps) {
  const {
    forms,
    formId,
    versi,
    versiTerpilih,
    formVersionId,
    definisi,
    loading,
    loadingDefinisi,
    definisiError,
    saving,
    error,
    bisaUbah,
    pilihForm,
    pilihVersi,
    buatForm,
    hapusForm,
    ringkasanHapus,
    bukaDialogHapus,
    tutupDialogHapus,
    terbitkan,
    buatDraft,
    buatDraftDanSimpan,
    bukaDialogHapusDraft,
    tutupDialogHapusDraft,
    ringkasanHapusDraft,
    hapusDraft,
  } = useFormBuilder()

  const toast = useToast()
  const navigate = useNavigate()
  const draft = useFormBuilderDraft()
  const { loadDocument, clearDocument, document, ...draftRest } = draft

  const [modalForm, setModalForm] = useState(false)
  const [nama, setNama] = useState('')
  const [deskripsi, setDeskripsi] = useState('')
  const [targetHapus, setTargetHapus] = useState<{
    formId: number
    nama: string
  } | null>(null)

  const formTerpilih = forms.find((f) => f.id === formId) ?? null

  useEffect(() => {
    if (
      mode === 'editor' &&
      !loading &&
      selectedFormId &&
      formId !== selectedFormId
    ) {
      if (forms.some((form) => form.id === selectedFormId)) {
        void pilihForm(selectedFormId)
      }
    }
  }, [mode, loading, selectedFormId, formId, forms, pilihForm])

  const tambahForm = async () => {
    if (!nama.trim()) return
    await buatForm(nama.trim(), deskripsi.trim())
    setModalForm(false)
    setNama('')
    setDeskripsi('')
  }

  const konfirmasiHapus = async (konfirmasiNama: string | null) => {
    if (!targetHapus) return
    const hasil = await hapusForm(
      targetHapus.formId,
      konfirmasiNama ?? undefined,
    )
    if (!hasil) return
    setTargetHapus(null)
    toast(
      hasil.jumlahSubmit > 0
        ? `Form dihapus permanen: ${hasil.jumlahVersi} versi, ${hasil.jumlahSubmit} isian, ${hasil.jumlahJawaban} jawaban.`
        : `Form dihapus: ${hasil.jumlahVersi} versi, ${hasil.jumlahJawaban} jawaban.`,
    )
  }

  useEffect(() => {
    if (definisi) {
      loadDocument(definisi)
    } else {
      clearDocument()
    }
  }, [definisi, loadDocument, clearDocument])

  const konfirmasiHapusDraft = async () => {
    const berhasil = await hapusDraft()
    if (!berhasil) return
    const r = ringkasanHapusDraft
    toast(
      r
        ? `Versi dihapus: ${r.jumlahSection} section, ${r.jumlahField} pertanyaan.`
        : 'Versi dihapus.',
    )
  }

  const sedangAktif = versiTerpilih?.status === 'published'
  const bisaEdit = bisaUbah || sedangAktif

  const terbitkanDraft = async () => {
    if (!bisaUbah || saving || draftRest.saving) return
    const hasilBuild = await draftRest.buildForm()
    if (hasilBuild) await terbitkan()
  }

  const simpanEditAktifSebagaiDraftBaru = async () => {
    if (!sedangAktif || saving || draftRest.saving) return
    await buatDraftDanSimpan(async (draftVersionId) =>
      Boolean(await draftRest.buildForm(draftVersionId)),
    )
  }

  const buatDraftBerikutnya = async () => {
    if (saving || draftRest.saving) return
    // Draft yang sedang diedit harus disimpan dulu supaya draft berikutnya
    // menyalin perubahan terakhir, bukan struktur lama dari database.
    if (bisaUbah && !(await draftRest.buildForm())) return
    await buatDraft()
  }

  return (
    <div className="mt-4">
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}

      {mode === 'editor' &&
      !loading &&
      selectedFormId &&
      !forms.some((form) => form.id === selectedFormId) ? (
        <EmptyState title="Form tidak ditemukan." className="mt-3">
          <p>Kembali ke Kelola untuk memilih form yang tersedia.</p>
        </EmptyState>
      ) : null}

      {mode === 'list' ? (
        <Card>
          <CardHeader
            title="Daftar Formulir"
            actions={
              <Button
                variant="primary"
                size="sm"
                onClick={() => setModalForm(true)}
              >
                + Form Baru
              </Button>
            }
          />

          {loading ? (
            <div className="flex items-center gap-3 p-2">
              <Loader size="xs" color="gray" />
              <p className="mt-1 text-sm text-muted">Memuat daftar form...</p>
            </div>
          ) : null}

          {!loading && forms.length === 0 ? (
            <EmptyState title="Belum ada form." className="mt-3">
              <p>Buat form dulu, lalu susun pertanyaannya per section.</p>
            </EmptyState>
          ) : null}

          {forms.length > 0 ? (
            <ul className="mt-4 divide-y divide-line-2">
              {forms.map((form) => (
                <li key={form.id} className="py-2 first:pt-0 last:pb-0">
                  <div
                    className={`flex min-h-13 w-full flex-wrap items-center justify-between gap-2.5 rounded-[6px] px-3 py-2 transition-colors duration-180 ${
                      form.id === formId
                        ? 'bg-nav-active'
                        : 'hover:bg-surface-warm'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        void navigate({
                          to: '/kelola/form-builder/$formId',
                          params: { formId: String(form.id) },
                        })
                      }}
                      className="flex-1 cursor-pointer text-left text-sm font-semibold text-ink-strong"
                    >
                      {form.nama}
                    </button>
                    <div className="flex flex-wrap items-center gap-3">
                      {form.kode ? (
                        <StatusBadge variant="process">Bawaan</StatusBadge>
                      ) : null}
                      <StatusBadge variant={form.aktif ? 'done' : 'off'}>
                        {form.aktif ? 'Aktif' : 'Nonaktif'}
                      </StatusBadge>
                      {form.kode ? null : (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            setTargetHapus({ formId: form.id, nama: form.nama })
                            void bukaDialogHapus(form.id)
                          }}
                          disabled={saving}
                        >
                          Hapus
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : null}

      {mode === 'editor' && formTerpilih ? (
        <>
          <Card className="my-3">
            <CardHeader
              title={`Versi: ${formTerpilih.nama}`}
              actions={
                <>
                  {sedangAktif ? (
                    <span
                      aria-disabled="true"
                      className="inline-flex min-h-11 select-none items-center gap-1.5 rounded-[6px] border border-accent-border bg-accent-light px-3.5 text-sm font-semibold text-accent"
                    >
                      <Check className="h-4 w-4" /> Aktif
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      disabled={!bisaUbah || saving || draftRest.saving}
                      variant="export"
                      onClick={() => void terbitkanDraft()}
                    >
                      Aktifkan
                    </Button>
                  )}
                  <Button
                    size="sm"
                    disabled={saving || draftRest.saving}
                    onClick={() => void buatDraftBerikutnya()}
                  >
                    + Draft
                  </Button>
                  {versiTerpilih &&
                  (versiTerpilih.status === 'draft' ||
                    versiTerpilih.status === 'archived') &&
                  versi.length > 1 ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger-soft"
                      disabled={saving || draftRest.saving}
                      onClick={() =>
                        formVersionId
                          ? void bukaDialogHapusDraft(formVersionId)
                          : null
                      }
                      aria-label={
                        versiTerpilih.status === 'draft'
                          ? 'Hapus Draft'
                          : 'Hapus Arsip'
                      }
                      title="Hapus versi ini beserta section dan pertanyaannya"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  ) : null}
                </>
              }
            />

            <div className="mt-3 flex flex-wrap items-end gap-2">
              {versi.map((v) => (
                <Button
                  key={v.id}
                  size="sm"
                  variant={v.id === formVersionId ? 'export' : 'default'}
                  onClick={() => void pilihVersi(v.id)}
                >
                  v{v.version} · {LABEL_STATUS[v.status] ?? v.status}
                </Button>
              ))}
            </div>

            {sedangAktif ? (
              <p className="mt-3 text-[13px] text-muted">
                Versi ini sedang aktif. Perubahan yang disimpan akan membuat
                draft baru tanpa menimpa versi aktif.
              </p>
            ) : versiTerpilih && !bisaUbah ? (
              <p className="mt-3 text-[13px] text-muted">
                Versi ini{' '}
                {LABEL_STATUS[versiTerpilih.status]?.toLowerCase() ??
                  versiTerpilih.status}{' '}
                dan tidak bisa diubah. Buat draft berikutnya untuk
                menyuntingnya.
              </p>
            ) : null}
          </Card>

          {loadingDefinisi || !definisi ? (
            definisiError ? (
              <p className="mt-3 text-[13px] text-danger">
                Gagal memuat definisi: {definisiError}
              </p>
            ) : (
              <Card className="mt-3 flex min-h-60 flex-col items-center justify-center gap-3 py-12 text-center">
                <Loader size="md" color="teal" />
                <p className="text-base font-medium text-ink">
                  Memuat isi form…
                </p>
              </Card>
            )
          ) : (
            <FormBuilderWorkspace
              formVersionId={formVersionId!}
              bisaUbah={bisaEdit}
              sedangAktif={sedangAktif}
              kodeForm={formTerpilih.kode ?? null}
              document={document}
              draft={draftRest}
              onSaveAndActivate={
                sedangAktif ? simpanEditAktifSebagaiDraftBaru : terbitkanDraft
              }
              activating={saving}
            />
          )}
        </>
      ) : null}

      {modalForm ? (
        <AdminModal
          title="Form Baru"
          onClose={() => setModalForm(false)}
          onSave={() => void tambahForm()}
        >
          <label className="grid gap-1">
            <span className="text-xs font-bold text-ink-2">Nama form</span>
            <Input
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Monitoring Ibu Hamil"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-xs font-bold text-ink-2">
              Deskripsi (opsional)
            </span>
            <Textarea
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
            />
          </label>
        </AdminModal>
      ) : null}

      {targetHapus ? (
        <HapusFormDialog
          nama={targetHapus.nama}
          ringkasan={ringkasanHapus}
          busy={saving}
          onClose={() => {
            setTargetHapus(null)
            tutupDialogHapus()
          }}
          onConfirm={(konfirmasiNama) => void konfirmasiHapus(konfirmasiNama)}
        />
      ) : null}

      {ringkasanHapusDraft ? (
        <HapusDraftDialog
          version={versiTerpilih?.version ?? 0}
          status={versiTerpilih?.status === 'archived' ? 'archived' : 'draft'}
          ringkasan={ringkasanHapusDraft}
          busy={saving}
          onClose={tutupDialogHapusDraft}
          onConfirm={() => void konfirmasiHapusDraft()}
        />
      ) : null}
    </div>
  )
}
