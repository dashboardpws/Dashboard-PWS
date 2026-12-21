import { MAX_FOTO } from '@/lib/constants'
import {
  compressDataUrl,
  dataUrlBytes,
  fileToDataUrl,
  MAX_TOTAL_BYTES,
  mimeFotoDidukung,
  ukuranFotoValid,
} from '@/lib/foto-file'

export interface FotoJawaban {
  name: string
  dataUrl?: string
  path?: string
  url?: string
}

export function daftarFotoJawaban(value: unknown): FotoJawaban[] {
  if (!Array.isArray(value)) return []

  const hasil: FotoJawaban[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const o = item as Record<string, unknown>
    const dataUrl = typeof o.dataUrl === 'string' ? o.dataUrl : undefined
    const path = typeof o.path === 'string' ? o.path : undefined
    if (!dataUrl && !path) continue

    hasil.push({
      name: typeof o.name === 'string' ? o.name : '',
      ...(dataUrl ? { dataUrl } : {}),
      ...(path ? { path } : {}),
      ...(typeof o.url === 'string' ? { url: o.url } : {}),
    })
    if (hasil.length >= MAX_FOTO) break
  }
  return hasil
}

export async function tambahFotoJawaban(
  existing: readonly FotoJawaban[],
  files: readonly File[],
): Promise<{ fotos: FotoJawaban[]; skipped: number }> {
  const added: FotoJawaban[] = []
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
    // Potong 200 karakter mengikuti batas validasi server agar nama file kamera tidak ditolak.
    added.push({ name: file.name.slice(0, 200), dataUrl })
  }

  return { fotos: [...existing, ...added], skipped }
}

export function fotoJawabanUntukSimpan(
  foto: FotoJawaban,
): { name: string; path: string } | null {
  if (!foto.path) return null
  return { name: foto.name, path: foto.path }
}

export function nilaiFotoUntukDb(value: unknown): unknown {
  return daftarFotoJawaban(value)
    .map(fotoJawabanUntukSimpan)
    .filter((foto): foto is { name: string; path: string } => foto !== null)
}
