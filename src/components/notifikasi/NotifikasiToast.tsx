import { useEffect } from 'react'
import { useLocation, Link } from '@tanstack/react-router'
import { notifications } from '@mantine/notifications'
import { useNotifikasi } from '@/hooks/notifikasi/use-notifikasi'
import {
  bacaDitampilkan,
  pilihKandidatToast,
  tandaiDitampilkan,
  DURASI_TOAST,
} from '@/lib/notifikasi/toast-dedup'
import { warningTarget } from '@/lib/dashboard/warning'

/**
 * Menampilkan maksimal SATU pengingat ringkas per sesi agar layar HP tidak
 * tertutup tumpukan notifikasi. Di Dashboard sendiri bagian "Perlu Perhatian"
 * sudah tampil langsung sehingga toast tidak perlu muncul di sana.
 */
export function NotifikasiToast() {
  const location = useLocation()
  const { warnings, loading, error } = useNotifikasi()

  useEffect(() => {
    if (loading || error) return
    if (
      location.pathname === '/' ||
      location.pathname.startsWith('/notifikasi')
    )
      return

    const kandidat = pilihKandidatToast(warnings, bacaDitampilkan())
    if (kandidat.length === 0) return

    tandaiDitampilkan(kandidat.map((w) => w.id))

    const pertama = kandidat[0]!
    const target = warningTarget(pertama)

    if (kandidat.length === 1) {
      notifications.show({
        id: pertama.id,
        autoClose: DURASI_TOAST,
        withCloseButton: true,
        title: pertama.title,
        message: (
          <Link
            to={target.to}
            search={target.search as never}
            hash={target.hash}
            onClick={() => notifications.hide(pertama.id)}
            className="text-sm font-semibold text-accent hover:underline"
          >
            Buka rincian
          </Link>
        ),
      })
      return
    }

    const ringkasId = `ringkas-${pertama.id}`
    notifications.show({
      id: ringkasId,
      autoClose: DURASI_TOAST,
      withCloseButton: true,
      title: `${kandidat.length} hal perlu perhatian`,
      message: (
        <Link
          to="/notifikasi"
          onClick={() => notifications.hide(ringkasId)}
          className="text-sm font-semibold text-accent hover:underline"
        >
          Lihat daftar notifikasi
        </Link>
      ),
    })
  }, [loading, error, warnings, location.pathname])

  return null
}
