import { useAsyncData } from '@/hooks/use-async-data'
import { listPetugasAktif } from '@/lib/api/server-fns'
import type { OpsiPetugas } from '@/lib/petugas/user-registry'

export function usePetugasOpsi() {
  const {
    data: petugasOpsi,
    loading,
    error,
    reload,
  } = useAsyncData(
    () => listPetugasAktif({ data: { fasKesId: null } }),
    [],
    [] as OpsiPetugas[],
    {
      cancel: false,
      mapError: () => 'Gagal memuat daftar petugas.',
    },
  )

  return { petugasOpsi, loading, error, refresh: reload }
}
