import { BLOCKED_MIME, MAX_FILE_BYTES } from '@/lib/constants'

export const MAX_TOTAL_BYTES = Math.floor(12 * 1024 * 1024)
const MAX_DIM = 1280

function isBlockedImage(file: File): boolean {
  const mime = file.type.toLowerCase()
  if (BLOCKED_MIME.has(mime)) return true
  return file.name.toLowerCase().endsWith('.svg')
}

export function mimeFotoDidukung(file: File): string {
  if (isBlockedImage(file)) return ''
  return file.type.startsWith('image/') ? file.type : ''
}

// 32 KB agar jauh di bawah batas argumen V8 (~124 KB) saat spread ke `String.fromCharCode`.
const UKURAN_POTONGAN = 0x8000

function bytesKeBase64(bytes: Uint8Array): string {
  let biner = ''
  for (let i = 0; i < bytes.length; i += UKURAN_POTONGAN) {
    biner += String.fromCharCode(...bytes.subarray(i, i + UKURAN_POTONGAN))
  }
  return btoa(biner)
}

// Vite tidak mem-polyfill `Buffer` di klien, jadi browser memakai cabang `btoa`.
export async function fileToDataUrl(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const base64 =
    typeof Buffer !== 'undefined'
      ? Buffer.from(buf).toString('base64')
      : bytesKeBase64(new Uint8Array(buf))
  return `data:${file.type || 'image/jpeg'};base64,${base64}`
}

export function dataUrlBytes(dataUrl: string | undefined): number {
  if (!dataUrl) return 0
  const comma = dataUrl.indexOf(',')
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
  return Math.floor((b64.length * 3) / 4)
}

export function compressDataUrl(dataUrl: string): Promise<string> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(dataUrl)
  }
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      try {
        const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(dataUrl)
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        const out = canvas.toDataURL('image/jpeg', 0.7)
        resolve(out.length < dataUrl.length ? out : dataUrl)
      } catch {
        resolve(dataUrl)
      }
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

export function ukuranFotoValid(file: File): boolean {
  return file.size > 0 && file.size <= MAX_FILE_BYTES
}
