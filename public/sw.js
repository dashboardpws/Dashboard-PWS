self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  const teks = event.data ? event.data.text() : ''
  let data = {}
  try {
    data = teks ? JSON.parse(teks) : {}
  } catch {
    data = { body: teks }
  }

  const title = data.title || 'Dashboard PWS'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      data: { url: data.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (list) => {
        for (const client of list) {
          if (
            client.url.startsWith(self.location.origin) &&
            'focus' in client
          ) {
            if ('navigate' in client) {
              try {
                await client.navigate(url)
              } catch {
                // Navigasi bisa ditolak (mis. form belum tersimpan); fokus saja.
              }
            }
            return client.focus()
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(url)
        return undefined
      }),
  )
})
