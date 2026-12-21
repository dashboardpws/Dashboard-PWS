import { getNotifikasiData } from '@/lib/api/server-fns'
import { subscribe, emit } from '@/lib/nav/events'
import type { NotifikasiData } from './types'

const CACHE_TTL = 5 * 60 * 1000

let cache: { data: NotifikasiData; expires: number } | null = null
let inflight: Promise<NotifikasiData> | null = null

export async function getNotifikasi(): Promise<NotifikasiData> {
  const now = Date.now()
  if (cache && cache.expires > now) return cache.data
  if (!inflight) inflight = getNotifikasiData()
  try {
    const data = await inflight
    cache = { data, expires: Date.now() + CACHE_TTL }
    return data
  } finally {
    inflight = null
  }
}

export function invalidateNotifikasi(): void {
  cache = null
  inflight = null
  emit()
}

export function onNotifikasiChange(listener: () => void): () => void {
  return subscribe(listener)
}
