import type { KunjunganRumahFoto } from './models'
import { createRecordId } from './types'
import { MAX_FOTO } from '@/lib/constants'
import {
  compressDataUrl,
  dataUrlBytes,
  fileToDataUrl,
  MAX_TOTAL_BYTES,
  mimeFotoDidukung,
  ukuranFotoValid,
} from '@/lib/foto-file'

export interface PrepareResult {
  added: KunjunganRumahFoto[]
  skipped: number
}

export async function prepareFotos(
  existing: KunjunganRumahFoto[],
  files: File[],
): Promise<PrepareResult> {
  const added: KunjunganRumahFoto[] = []
  let skipped = 0
  let total = existing.reduce((acc, f) => acc + dataUrlBytes(f.dataUrl), 0)

  for (const file of files) {
    if (existing.length + added.length >= MAX_FOTO) {
      skipped++
      continue
    }
    if (!mimeFotoDidukung(file) || !ukuranFotoValid(file)) {
      skipped++
      continue
    }

    let dataUrl: string
    try {
      const raw = await fileToDataUrl(file)
      dataUrl = await compressDataUrl(raw)
    } catch {
      skipped++
      continue
    }

    if (total + dataUrlBytes(dataUrl) > MAX_TOTAL_BYTES) {
      skipped++
      continue
    }
    total += dataUrlBytes(dataUrl)
    added.push({
      id: createRecordId(),
      name: file.name,
      dataUrl,
      caption: '',
      takenAt: new Date().toISOString(),
    })
  }
  return { added, skipped }
}
