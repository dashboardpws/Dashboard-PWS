import { useCallback, useEffect, useState } from 'react'
import {
  ambilEditorForm,
  buatDraftBuilder,
  buatFormBuilder,
  daftarVersiBuilder,
  hapusDraftBuilder,
  hapusFormBuilder,
  listFormBuilder,
  ringkasanHapusDraftBuilder,
  terbitkanVersiBuilder,
  ringkasanHapusFormBuilder,
} from '@/lib/api/server-fns'
import { invalidateNavForms } from '@/lib/nav/nav-forms-cache'
import type { ambilDefinisiVersi } from '@/lib/server/form-builder/definisi-versi.server'
import type {
  daftarVersiForm,
  HasilHapusForm,
  listFormBaru,
} from '@/lib/server/form-builder/form.server'
import type {
  RingkasanHapusDraft,
  RingkasanHapusForm,
} from '@/lib/service/form-builder/validasi'

export type DefinisiVersi = Awaited<ReturnType<typeof ambilDefinisiVersi>>
export type BarisVersi = Awaited<ReturnType<typeof daftarVersiForm>>[number]
export type BarisFormBaru = Awaited<ReturnType<typeof listFormBaru>>[number]

function pesanError(
  err: unknown,
  cadangan = 'Gagal menyimpan perubahan form.',
): string {
  if (err instanceof Error && err.message) return err.message
  return cadangan
}

export function useFormBuilder() {
  const [forms, setForms] = useState<BarisFormBaru[]>([])
  const [formId, setFormId] = useState<number | null>(null)
  const [versi, setVersi] = useState<BarisVersi[]>([])
  const [formVersionId, setFormVersionId] = useState<string | null>(null)
  const [definisi, setDefinisi] = useState<DefinisiVersi | null>(null)
  const [loadingForms, setLoadingForms] = useState(true)
  const [loadingDefinisi, setLoadingDefinisi] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [definisiError, setDefinisiError] = useState<string | null>(null)
  const [ringkasanHapus, setRingkasanHapus] =
    useState<RingkasanHapusForm | null>(null)
  const [ringkasanHapusDraft, setRingkasanHapusDraft] =
    useState<RingkasanHapusDraft | null>(null)

  const versiTerpilih = versi.find((v) => v.id === formVersionId) ?? null
  const bisaUbah = versiTerpilih?.status === 'draft'
  const bawaan = (forms.find((f) => f.id === formId)?.kode ?? null) !== null

  const muatForms = useCallback(async () => {
    setLoadingForms(true)
    setError(null)
    try {
      const daftar = await listFormBuilder()
      setForms(daftar)
    } catch (err) {
      setError(pesanError(err))
    } finally {
      setLoadingForms(false)
    }
  }, [])

  useEffect(() => {
    void muatForms()
  }, [muatForms])

  const muatDefinisi = useCallback(async (versionId: string) => {
    setLoadingDefinisi(true)
    setDefinisiError(null)
    try {
      setDefinisi(await ambilEditorForm({ data: { formVersionId: versionId } }))
    } catch (err) {
      setDefinisiError(pesanError(err))
      setDefinisi(null)
    } finally {
      setLoadingDefinisi(false)
    }
  }, [])

  const pilihForm = useCallback(async (id: number) => {
    setFormId(id)
    setFormVersionId(null)
    setDefinisi(null)
    setVersi([])
    setError(null)
    setDefinisiError(null)
    setLoadingDefinisi(true)
    try {
      const daftar = await daftarVersiBuilder({ data: { formId: id } })
      setVersi(daftar)
      const draft = daftar.find((v) => v.status === 'draft') ?? daftar[0]
      if (draft) {
        setFormVersionId(draft.id)
        setDefinisi(
          await ambilEditorForm({ data: { formVersionId: draft.id } }),
        )
      } else {
        setDefinisi(null)
      }
    } catch (err) {
      setDefinisiError(pesanError(err))
      setDefinisi(null)
    } finally {
      setLoadingDefinisi(false)
    }
  }, [])

  const pilihVersi = useCallback(
    async (versionId: string) => {
      setFormVersionId(versionId)
      await muatDefinisi(versionId)
    },
    [muatDefinisi],
  )

  const buatForm = useCallback(
    async (nama: string, deskripsi: string) => {
      setSaving(true)
      setError(null)
      try {
        const hasil = await buatFormBuilder({ data: { nama, deskripsi } })
        await muatForms()
        await pilihForm(hasil.formId)
        invalidateNavForms()
      } catch (err) {
        setError(pesanError(err))
      } finally {
        setSaving(false)
      }
    },
    [muatForms, pilihForm],
  )

  const jalankan = useCallback(
    async (aksi: () => Promise<unknown>) => {
      setSaving(true)
      setError(null)
      try {
        await aksi()
        if (formVersionId) await muatDefinisi(formVersionId)
        if (formId) setVersi(await daftarVersiBuilder({ data: { formId } }))
      } catch (err) {
        setError(pesanError(err))
      } finally {
        setSaving(false)
      }
    },
    [formVersionId, formId, muatDefinisi],
  )

  const bukaDialogHapus = useCallback(async (id: number) => {
    setSaving(true)
    setError(null)
    try {
      setRingkasanHapus(
        await ringkasanHapusFormBuilder({ data: { formId: id } }),
      )
    } catch (err) {
      setError(pesanError(err, 'Ringkasan form tidak bisa dimuat. Coba lagi.'))
      setRingkasanHapus(null)
    } finally {
      setSaving(false)
    }
  }, [])

  const tutupDialogHapus = useCallback(() => setRingkasanHapus(null), [])

  const hapusForm = useCallback(
    async (
      id: number,
      konfirmasiNama?: string,
    ): Promise<HasilHapusForm | null> => {
      setSaving(true)
      setError(null)
      try {
        const hasil = await hapusFormBuilder({
          data: {
            formId: id,
            hapusPermanent: true,
            konfirmasiNama: konfirmasiNama ?? null,
          },
        })
        setForms((sebelum) => sebelum.filter((f) => f.id !== id))
        setRingkasanHapus(null)
        if (id === formId) {
          setFormId(null)
          setFormVersionId(null)
          setDefinisi(null)
          setVersi([])
        }
        return hasil
      } catch (err) {
        setError(pesanError(err, 'Form tidak bisa dihapus. Coba lagi.'))
        return null
      } finally {
        setSaving(false)
      }
    },
    [formId],
  )

  const terbitkan = useCallback(() => {
    if (!formVersionId) return Promise.resolve()
    return jalankan(async () => {
      await terbitkanVersiBuilder({ data: { formVersionId } })
      invalidateNavForms()
    })
  }, [jalankan, formVersionId])

  const buatDraft = useCallback(async () => {
    if (!formId) return
    setSaving(true)
    setError(null)
    setDefinisiError(null)
    setLoadingDefinisi(true)
    try {
      const baru = await buatDraftBuilder({
        data: { formId, dariVersiId: formVersionId ?? undefined },
      })
      const [daftar, definisiBaru] = await Promise.all([
        daftarVersiBuilder({ data: { formId } }),
        ambilEditorForm({ data: { formVersionId: baru } }),
      ])
      setVersi(daftar)
      setFormVersionId(baru)
      setDefinisi(definisiBaru)
    } catch (err) {
      setError(pesanError(err, 'Draft baru tidak bisa dibuat.'))
    } finally {
      setSaving(false)
      setLoadingDefinisi(false)
    }
  }, [formId, formVersionId])

  const buatDraftDanSimpan = useCallback(
    async (
      simpanKeVersi: (draftVersionId: string) => Promise<boolean>,
    ): Promise<boolean> => {
      if (!formId || !formVersionId) return false
      setSaving(true)
      setError(null)
      setDefinisiError(null)
      try {
        // Salin versi aktif dulu agar ID section/field lama tetap dikenali saat payload disimpan.
        const baru = await buatDraftBuilder({
          data: { formId, dariVersiId: formVersionId },
        })
        const berhasil = await simpanKeVersi(baru)
        if (!berhasil) {
          // Bersihkan draft salinan bila validasi gagal supaya tidak menumpuk draft kosong.
          await hapusDraftBuilder({ data: { formVersionId: baru } }).catch(
            () => {},
          )
          return false
        }
        const [daftar, definisiBaru] = await Promise.all([
          daftarVersiBuilder({ data: { formId } }),
          ambilEditorForm({ data: { formVersionId: baru } }),
        ])
        setVersi(daftar)
        setFormVersionId(baru)
        setDefinisi(definisiBaru)
        return true
      } catch (err) {
        setError(pesanError(err, 'Draft baru tidak bisa disimpan.'))
        return false
      } finally {
        setSaving(false)
      }
    },
    [formId, formVersionId],
  )

  const bukaDialogHapusDraft = useCallback(async (versionId: string) => {
    setSaving(true)
    setError(null)
    try {
      setRingkasanHapusDraft(
        await ringkasanHapusDraftBuilder({
          data: { formVersionId: versionId },
        }),
      )
    } catch (err) {
      setError(pesanError(err, 'Isi versi tidak bisa dimuat. Coba lagi.'))
      setRingkasanHapusDraft(null)
    } finally {
      setSaving(false)
    }
  }, [])

  const tutupDialogHapusDraft = useCallback(
    () => setRingkasanHapusDraft(null),
    [],
  )

  const hapusDraft = useCallback(async (): Promise<boolean> => {
    if (!formVersionId || !formId) return false
    setSaving(true)
    setError(null)
    try {
      await hapusDraftBuilder({ data: { formVersionId } })
      setRingkasanHapusDraft(null)

      const daftar = await daftarVersiBuilder({ data: { formId } })
      setVersi(daftar)

      const berikut = daftar.find((v) => v.status === 'draft') ?? daftar[0]
      if (berikut) {
        setFormVersionId(berikut.id)
        setDefinisi(
          await ambilEditorForm({ data: { formVersionId: berikut.id } }),
        )
      } else {
        setFormVersionId(null)
        setDefinisi(null)
      }
      return true
    } catch (err) {
      setError(pesanError(err, 'Versi tidak bisa dihapus. Coba lagi.'))
      setRingkasanHapusDraft(null)
      return false
    } finally {
      setSaving(false)
    }
  }, [formVersionId, formId])

  return {
    forms,
    formId,
    versi,
    versiTerpilih,
    bawaan,
    formVersionId,
    definisi,
    loading: loadingForms,
    loadingDefinisi,
    definisiError,
    saving,
    error,
    bisaUbah,
    muatForms,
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
  }
}
