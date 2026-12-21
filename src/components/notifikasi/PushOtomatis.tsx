import { useEffect } from 'react'
import {
  daftarLanggananPush,
  siapPushBrowser,
} from '@/hooks/notifikasi/use-push-subscription'

let sudahDicoba = false

async function cobaDaftar(): Promise<void> {
  if (sudahDicoba) return
  sudahDicoba = true
  try {
    await daftarLanggananPush()
  } catch {}
}

export function PushOtomatis() {
  useEffect(() => {
    if (sudahDicoba) return
    if (!siapPushBrowser()) return

    const izin = Notification.permission
    if (izin === 'denied') return
    if (izin === 'granted') {
      void cobaDaftar()
      return
    }

    // Browser memblokir `requestPermission()` tanpa transient user activation.
    const padaInteraksi = () => {
      bersih()
      void cobaDaftar()
    }
    const bersih = () => {
      document.removeEventListener('pointerdown', padaInteraksi, true)
      document.removeEventListener('keydown', padaInteraksi, true)
    }

    document.addEventListener('pointerdown', padaInteraksi, true)
    document.addEventListener('keydown', padaInteraksi, true)

    return bersih
  }, [])

  return null
}
