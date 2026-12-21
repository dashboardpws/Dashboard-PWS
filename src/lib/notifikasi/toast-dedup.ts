import { sortWarnings } from '@/lib/dashboard/warning'
import type { Warning, WarningSeverity } from '@/lib/dashboard/warning'

export const KUNCI_SIMPAN = 'pws:notifikasi-toast:v1'

export const BATAS_RIWAYAT_ID = 50

export const BATAS_TOAST_PER_SESI = 50

export const SEVERITY_TOAST: readonly WarningSeverity[] = [
  'critical',
  'attention',
  'reminder',
  'info',
]

export const DURASI_TOAST = 6000

export interface SimpanToast {
  baca: () => string[]
  tulis: (ids: string[]) => void
}

export function simpanSession(): SimpanToast {
  return {
    baca(): string[] {
      try {
        if (typeof window === 'undefined') return []
        const mentah = window.sessionStorage.getItem(KUNCI_SIMPAN)
        if (!mentah) return []
        const isi: unknown = JSON.parse(mentah)
        if (!Array.isArray(isi)) return []
        return isi.filter((x): x is string => typeof x === 'string')
      } catch {
        return []
      }
    },
    tulis(ids: string[]): void {
      try {
        if (typeof window === 'undefined') return
        window.sessionStorage.setItem(KUNCI_SIMPAN, JSON.stringify(ids))
      } catch {}
    },
  }
}

export const SIMPAN_TOAST: SimpanToast = simpanSession()

export function bacaDitampilkan(simpan: SimpanToast = SIMPAN_TOAST): string[] {
  try {
    return simpan.baca()
  } catch {
    return []
  }
}

// Catat ID saat masuk antrean agar invalidateNotifikasi() di tengah tampilan tidak memunculkan ulang toast.
export function tandaiDitampilkan(
  idBaru: readonly string[],
  simpan: SimpanToast = SIMPAN_TOAST,
): string[] {
  const gabung: string[] = []
  const hafal = new Set<string>()
  for (const id of [...bacaDitampilkan(simpan), ...idBaru]) {
    if (hafal.has(id)) continue
    hafal.add(id)
    gabung.push(id)
  }
  const hasil = gabung.slice(-BATAS_RIWAYAT_ID)
  try {
    simpan.tulis(hasil)
  } catch {}
  return hasil
}

export function pilihKandidatToast(
  warnings: readonly Warning[],
  sudahTampil: readonly string[],
): Warning[] {
  const sudah = new Set(sudahTampil)
  const layak = warnings.filter(
    (w) =>
      w.status === 'active' &&
      SEVERITY_TOAST.includes(w.severity) &&
      !sudah.has(w.id),
  )
  const sisaKuota = Math.max(0, BATAS_TOAST_PER_SESI - sudahTampil.length)
  return sortWarnings(layak).slice(0, sisaKuota)
}
