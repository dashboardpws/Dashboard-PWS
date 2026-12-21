import { useCallback } from 'react'
import { useAsyncData } from '@/hooks/use-async-data'
import { listKegiatan, saveKegiatan } from '@/lib/api/server-fns'
import type { KegiatanRecord, Peserta } from './use-kegiatan'

/** Berbeda dari `KegiatanRecord.petugas` (`users.id`), di sini berisi nama petugas dari tabel `users`. */
export interface KegiatanRow extends KegiatanRecord {
  id: string
  peserta?: Peserta[]
}

export function useKegiatanRecords() {
  const {
    data: records,
    loading,
    error,
    reload,
  } = useAsyncData(
    async () => {
      const rows = (await listKegiatan()) as unknown as KegiatanRow[]
      return Array.isArray(rows) ? rows : []
    },
    [],
    [] as KegiatanRow[],
    {
      cancel: false,
      mapError: () => 'Gagal memuat kegiatan dari database.',
    },
  )

  const saveRecord = useCallback(
    async (
      rec: KegiatanRecord & { peserta?: Peserta[]; fotoCaptions?: string[] },
    ): Promise<KegiatanRow> => {
      const saved = (await saveKegiatan({
        data: { record: rec as unknown as Record<string, unknown> },
      })) as unknown as KegiatanRow
      await reload()
      return saved
    },
    [reload],
  )

  return { records, loading, error, refresh: reload, saveRecord }
}
