import { simpanPushSubscriptionFn } from '@/lib/api/server-fns'

const TANDA_SIMPAN = 'push.langganan-terdaftar'
const TTL_TANDA_SIMPAN_MS = 24 * 60 * 60_000

interface TandaLanggananTersimpan {
  endpoint: string
  at: number
}

function bacaTandaTersimpan(): TandaLanggananTersimpan | null {
  try {
    const mentah = localStorage.getItem(TANDA_SIMPAN)
    if (!mentah) return null
    const parsed: unknown = JSON.parse(mentah)
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof (parsed as { endpoint?: unknown }).endpoint !== 'string' ||
      typeof (parsed as { at?: unknown }).at !== 'number'
    ) {
      return null
    }
    return parsed as TandaLanggananTersimpan
  } catch {
    return null
  }
}

function tulisTandaTersimpan(endpoint: string): void {
  try {
    const data: TandaLanggananTersimpan = { endpoint, at: Date.now() }
    localStorage.setItem(TANDA_SIMPAN, JSON.stringify(data))
  } catch {}
}

export function siapPushBrowser(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export async function daftarLanggananPush(): Promise<void> {
  if (!siapPushBrowser()) {
    throw new Error(
      'Browser ini tidak mendukung Web Push. Di iPhone, tambahkan dashboard ke Layar Utama lebih dulu.',
    )
  }

  const kunciVapid = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
  if (!kunciVapid) {
    throw new Error(
      'Kunci VAPID publik belum diisi di env build (VITE_VAPID_PUBLIC_KEY).',
    )
  }

  // requestPermission() wajib dipanggil dari gesture pengguna (lihat PushOtomatis) agar tidak dibisukan browser.
  const izin =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission()
  if (izin !== 'granted') {
    throw new Error('Izin notifikasi tidak diberikan.')
  }

  const reg = await navigator.serviceWorker.register('/sw.js')
  const langganan =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      // Browser modern menerima kunci base64url langsung tanpa konversi Uint8Array.
      applicationServerKey: kunciVapid,
    }))

  const json = langganan.toJSON()
  const p256dh = json.keys?.p256dh
  const auth = json.keys?.auth
  if (!json.endpoint || !p256dh || !auth) {
    throw new Error('Langganan browser tidak lengkap.')
  }

  const tersimpan = bacaTandaTersimpan()
  if (
    tersimpan &&
    tersimpan.endpoint === json.endpoint &&
    Date.now() - tersimpan.at < TTL_TANDA_SIMPAN_MS
  ) {
    return
  }

  await simpanPushSubscriptionFn({
    data: {
      endpoint: json.endpoint,
      keys: { p256dh, auth },
      userAgent: navigator.userAgent,
    },
  })
  tulisTandaTersimpan(json.endpoint)
}
