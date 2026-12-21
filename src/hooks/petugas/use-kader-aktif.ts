import { useAsyncData } from '@/hooks/use-async-data'
import { listKaderUntukRekap } from '@/lib/api/server-fns'
import type { Staff } from '@/lib/petugas/staff'

export function useKaderAktif() {
  const {
    data: kader,
    loading,
    error,
    reload,
  } = useAsyncData(
    () => listKaderUntukRekap({ data: { fasKesId: null } }),
    [],
    [] as Staff[],
    {
      cancel: false,
      mapError: () => 'Gagal memuat daftar kader.',
    },
  )

  return { kader, staff: kader, loading, error, refresh: reload }
}
