import { eq } from 'drizzle-orm'
import webpush from 'web-push'
import { db } from '@/lib/server/db.server'
import { pushSubscriptions } from '@/lib/schema/schema'

export interface PushSubscriptionInput {
  endpoint: string
  keys: { p256dh: string; auth: string }
  userAgent?: string
}

/** Batas payload Web Push 4 KB; jaga tetap ringkas. */
export interface PushPayload {
  title: string
  body: string
  url?: string
}

export interface HasilKirimPush {
  terkirim: number
  gagal: number
}

let vapidSiap: boolean | null = null

// Tidak melempar saat env kosong/salah agar fitur Web Push opsional tidak menjatuhkan halaman lain.
export function konfigurasiWebPush(): boolean {
  if (vapidSiap !== null) return vapidSiap
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) {
    vapidSiap = false
    return false
  }
  const subject = (process.env.VAPID_SUBJECT ?? '').trim()
  if (!/^(mailto:|https:\/\/)/i.test(subject)) {
    console.error(
      'VAPID_SUBJECT wajib diisi URL berawalan mailto: atau https://',
    )
    vapidSiap = false
    return false
  }
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey)
  } catch (err) {
    console.error('VAPID tidak valid:', err)
    vapidSiap = false
    return false
  }
  vapidSiap = true
  return true
}

export async function simpanPushSubscription(input: PushSubscriptionInput) {
  await db
    .insert(pushSubscriptions)
    .values({
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent: input.userAgent ?? null,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: input.userAgent ?? null,
        lastUsedAt: new Date(),
      },
    })
}

export async function hapusPushSubscription(endpoint: string) {
  await db
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint))
}

async function listPushSubscriptions() {
  return db.select().from(pushSubscriptions)
}

export async function kirimPushKeSemua(
  payload: PushPayload,
): Promise<HasilKirimPush> {
  if (!konfigurasiWebPush()) return { terkirim: 0, gagal: 0 }

  const subs = await listPushSubscriptions()
  let terkirim = 0
  let gagal = 0
  const isi = JSON.stringify(payload)

  for (const s of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        isi,
      )
      terkirim++
      await db
        .update(pushSubscriptions)
        .set({ lastUsedAt: new Date() })
        .where(eq(pushSubscriptions.endpoint, s.endpoint))
    } catch (err) {
      gagal++
      const status = (err as { statusCode?: number }).statusCode
      // Hapus endpoint 404/410 agar cron tidak terus mengirim ke browser yang sudah tidak aktif.
      if (status === 404 || status === 410) {
        await hapusPushSubscription(s.endpoint)
      }
    }
  }

  return { terkirim, gagal }
}
