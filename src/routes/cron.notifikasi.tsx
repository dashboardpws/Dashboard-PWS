import { createFileRoute } from '@tanstack/react-router'
import {
  jalankanCronNotifikasi,
  secretCronCocok,
} from '@/lib/server/notifikasi/cron.server'

export const Route = createFileRoute('/cron/notifikasi')({
  server: {
    // Vercel Cron hanya memanggil URL GET langsung dan butuh respons JSON (bukan HTML loader).
    handlers: {
      GET: async ({ request }) => {
        if (!secretCronCocok(request)) {
          return Response.json({ error: 'secret tidak valid' }, { status: 401 })
        }
        const hasil = await jalankanCronNotifikasi()
        return Response.json(hasil)
      },
    },
  },
})
