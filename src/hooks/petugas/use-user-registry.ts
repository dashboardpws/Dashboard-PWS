import { useCallback } from 'react'
import { useAsyncData } from '@/hooks/use-async-data'
import {
  listFasKesOpsi,
  listUserRegistry,
  saveUserRegistry,
  setUserRegistryAktif,
} from '@/lib/api/server-fns'
import type { BarisPengguna, OpsiFasilitas } from '@/lib/petugas/user-registry'

export interface DraftPengguna {
  nama: string
  email: string
  password?: string
  fasKesId: number | null
  phone: string
  on: boolean
}

export function useUserRegistry() {
  const { data, loading, error, reload } = useAsyncData(
    async () => {
      const [daftar, fas] = await Promise.all([
        listUserRegistry(),
        listFasKesOpsi(),
      ])
      return { pengguna: daftar, fasilitas: fas }
    },
    [],
    { pengguna: [] as BarisPengguna[], fasilitas: [] as OpsiFasilitas[] },
    {
      cancel: false,
      mapError: () => 'Gagal memuat daftar pengguna dari database.',
    },
  )

  const { pengguna, fasilitas } = data

  const save = useCallback(
    async (id: string | null, draft: DraftPengguna) => {
      await saveUserRegistry({ data: { id, row: draft } })
      await reload()
    },
    [reload],
  )

  const setAktif = useCallback(
    async (id: string, aktif: boolean) => {
      await setUserRegistryAktif({ data: { id, aktif } })
      await reload()
    },
    [reload],
  )

  return {
    pengguna,
    fasilitas,
    loading,
    error,
    refresh: reload,
    save,
    setAktif,
  }
}
