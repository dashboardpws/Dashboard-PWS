import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { useKunjunganRumahTemplates } from './use-kunjungan-rumah-templates'
import { useKunjunganRumahRecords } from './use-kunjungan-rumah-records'
import { useToast } from '@/providers/toast'
import { prepareFotos } from '@/lib/kunjungan-rumah/fotos'
import { uploadFotoDataUrl } from '@/lib/upload-foto'
import { validateKunjunganRumah } from '@/lib/service/kunjungan-rumah/validate-kunjungan-rumah'
import {
  initialKunjunganRumahState,
  kunjunganRumahReducer,
} from '@/lib/kunjungan-rumah/store/kunjungan-rumah-reducer'
import {
  selectBahaCount,
  selectFillPercent,
  selectStepState,
} from '@/lib/kunjungan-rumah/store/kunjungan-rumah-selectors'
import {
  KUNJUNGAN_RUMAH_SCHEMA_VERSION,
  createRecordId,
} from '@/lib/kunjungan-rumah/types'
import type { KunjunganRumahRecord } from '@/lib/kunjungan-rumah/types'
import type { KunjunganRumahFoto } from '@/lib/kunjungan-rumah/models'
import type { KunjunganRumahState } from '@/lib/kunjungan-rumah/store/kunjungan-rumah-reducer'
import {
  payloadDariRecord,
  payloadSama,
} from '@/lib/kunjungan-rumah/bandingkan-payload'
import type { SasaranSuggestion } from '@/lib/kunjungan-rumah/sasaran/warga-row'
import {
  buatKrFieldBindings,
  bersihkanFieldTersembunyiKR,
  evaluasiVisibilitasKR,
  templateTerlihatKR,
  terapkanAutofillKeStateKR,
} from '@/lib/kunjungan-rumah/kr-state-bridge'

export interface UseKunjunganRumahFormOptions {
  record?: KunjunganRumahRecord | null
}

export type HasilSubmit =
  | { status: 'invalid' | 'error' | 'busy' }
  | { status: 'unchanged' }
  | { status: 'saved'; record: KunjunganRumahRecord }

// Selalu pakai id baru: edit disimpan sebagai riwayat baru agar record lama utuh.
function recordDariState(
  state: KunjunganRumahState,
  fotos: KunjunganRumahFoto[],
): KunjunganRumahRecord {
  return {
    id: createRecordId(),
    schemaVersion: KUNJUNGAN_RUMAH_SCHEMA_VERSION,
    clientId: createRecordId(),
    syncedAt: new Date().toISOString(),
    waktuSimpan: new Date().toISOString(),
    info: { ...state.info },
    sanitasi: { ...state.sanitasi },
    anggota: state.anggota.map((m) => ({ ...m })),
    penilaian: state.penilaian.map((p) => ({
      ...p,
      values: { ...p.values },
      checks: { ...p.checks },
      prioritas: [...p.prioritas],
    })),
    masalah: state.masalah.map((m) => ({ ...m })),
    hasil: state.hasil,
    jadwal: state.jadwal,
    ttd: state.ttd,
    fotos: fotos.map((f) => ({ ...f })),
    tambahan: { ...state.tambahan },
  }
}

export function useKunjunganRumahForm(opts?: UseKunjunganRumahFormOptions) {
  const {
    templates: templatesDasar,
    rulesAutofill,
    rulesVisibilitas,
  } = useKunjunganRumahTemplates()
  const toast = useToast()
  const record = opts?.record ?? null
  const [state, dispatch] = useReducer(kunjunganRumahReducer, undefined, () => {
    const s = initialKunjunganRumahState()
    const first = templatesDasar.hasilOpsi[0]
    if (first && s.hasil !== first) s.hasil = first
    return s
  })
  const bindings = useMemo(
    () => buatKrFieldBindings(templatesDasar),
    [templatesDasar],
  )
  const visibilitas = useMemo(
    () => evaluasiVisibilitasKR({ state, bindings, rules: rulesVisibilitas }),
    [state, bindings, rulesVisibilitas],
  )
  const templates = useMemo(
    () => templateTerlihatKR(templatesDasar, visibilitas, bindings),
    [templatesDasar, visibilitas, bindings],
  )
  const {
    records,
    loading: recordsLoading,
    error: recordsError,
    saveRecord,
    removeRecord: removeDbRecord,
  } = useKunjunganRumahRecords()
  const [fotoUploading, setFotoUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  // Ref menjaga klik ganda dalam frame yang sama sebelum state saving sempat re-render.
  const savingRef = useRef(false)

  useEffect(() => {
    const hasil = bersihkanFieldTersembunyiKR({
      state,
      bindings,
      visibilitas,
    })
    if (hasil.changed) dispatch({ type: 'REPLACE_STATE', state: hasil.state })
  }, [state, bindings, visibilitas])

  const handleWargaSelected = useCallback(
    (row: SasaranSuggestion) => {
      const stateKosong = kunjunganRumahReducer(state, {
        type: 'RESET_DATA_SASARAN',
      })
      const stateWithWarga = kunjunganRumahReducer(stateKosong, {
        type: 'APPLY_SASARAN',
        row,
      })
      const hasilAutofill = terapkanAutofillKeStateKR({
        state: stateWithWarga,
        bindings,
        rules: rulesAutofill,
        konteks: {
          wargaTerpilih: { ...row },
          anggotaKeluarga: stateWithWarga.anggota,
        },
      })
      dispatch({ type: 'REPLACE_STATE', state: hasilAutofill.state })
    },
    [state, bindings, rulesAutofill],
  )

  useEffect(() => {
    if (record) dispatch({ type: 'LOAD_RECORD', record })
  }, [record])

  const addFotos = useCallback(
    async (files: File[]): Promise<{ added: number; skipped: number }> => {
      setFotoUploading(true)
      try {
        const { added, skipped } = await prepareFotos(state.fotos, files)
        if (added.length > 0) {
          dispatch({ type: 'ADD_FOTOS', fotos: added })
          dispatch({
            type: 'SET_INVALID',
            invalid: { ...state.invalid, fotos: false },
          })
        }
        return { added: added.length, skipped }
      } finally {
        setFotoUploading(false)
      }
    },
    [state.fotos, state.invalid],
  )

  const setFotoCaption = useCallback((index: number, caption: string) => {
    dispatch({ type: 'SET_FOTO_CAPTION', index, caption })
  }, [])

  const removeFoto = useCallback((index: number) => {
    dispatch({ type: 'REMOVE_FOTO', index })
  }, [])

  const fillPercent = useMemo(
    () => selectFillPercent(state, templates),
    [state, templates],
  )
  const bahaCount = useMemo(() => selectBahaCount(state), [state.penilaian])
  const stepState = useMemo(
    () => selectStepState(state),
    [state.anggota, state.penilaian, state.ttd],
  )

  const handleSubmit = useCallback(async (): Promise<HasilSubmit> => {
    if (savingRef.current) return { status: 'busy' }
    const { ok, invalid } = validateKunjunganRumah({ ...state, templates })
    dispatch({ type: 'SET_INVALID', invalid })
    if (!ok) {
      toast('Periksa kembali isian yang wajib diisi.')
      return { status: 'invalid' }
    }
    // Bandingkan sebelum upload karena upload mengganti dataUrl/fileUrl dengan path.
    if (record) {
      const sekarang = payloadDariRecord(recordDariState(state, state.fotos))
      if (payloadSama(payloadDariRecord(record), sekarang)) {
        toast('Tidak ada perubahan data pada riwayat ini.')
        return { status: 'unchanged' }
      }
    }
    savingRef.current = true
    setSaving(true)
    try {
      const uploadErrors: string[] = []
      const fotos = await Promise.all(
        state.fotos.map(async (f) => {
          if (f.path || !f.dataUrl) return { ...f }
          try {
            const path = await uploadFotoDataUrl(f.dataUrl, 'kunjungan-rumah')
            const { dataUrl: _drop, fileUrl: _lama, ...rest } = f
            return { ...rest, path }
          } catch (e) {
            const detail = (e instanceof Error ? e.message : String(e)).slice(
              0,
              300,
            )
            uploadErrors.push(detail)
            console.error('[upload-foto]', JSON.stringify({ detail }))
            return { ...f }
          }
        }),
      )
      if (uploadErrors.length > 0) {
        toast(
          `Upload ${uploadErrors.length} foto gagal: ${uploadErrors[0]}. Data tetap tersimpan — salin pesan ini untuk diagnosis.`,
        )
      }
      const rec = recordDariState(state, fotos)
      const saved = await saveRecord(rec)
      toast(
        record
          ? `Riwayat baru ${rec.info.namaKK || 'keluarga'} tersimpan di database.`
          : `Kunjungan rumah ${rec.info.namaKK || 'keluarga'} tersimpan di database.`,
      )
      return { status: 'saved', record: saved }
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e)
      toast(`Gagal menyimpan ke database. ${detail}`.slice(0, 400))
      return { status: 'error' }
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }, [state, templates, record, toast, saveRecord])

  const reset = useCallback(() => {
    dispatch({ type: 'RESET' })
  }, [])

  const removeRecord = useCallback(
    async (id: string) => {
      await removeDbRecord(id)
    },
    [removeDbRecord],
  )

  return {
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
  }
}
