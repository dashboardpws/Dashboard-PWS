import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { useLocation } from '@tanstack/react-router'
import { AppTour } from '@/components/onboarding/AppTour'
import {
  langkahUntukHalaman,
  sudahMengikutiTour,
  tandaiTourSelesai,
  targetLangkah,
  TOUR_MOBILE_QUERY,
} from '@/lib/onboarding/tour'
import { useAuth } from '@/providers/auth'

interface TourContextValue {
  mulaiTour: () => void
  tersedia: boolean
}

const TourContext = createContext<TourContextValue>({
  mulaiTour: () => {},
  tersedia: false,
})

export function useTour(): TourContextValue {
  return useContext(TourContext)
}

export function TourProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const pathname = useLocation({ select: (location) => location.pathname })
  const daftarLangkah = langkahUntukHalaman(pathname)
  const tersedia = daftarLangkah.length > 0

  const [aktif, setAktif] = useState(false)
  const [langkah, setLangkah] = useState(0)
  const aktifRef = useRef(false)
  // Simpan pathname asal agar tandaiTourSelesai menandai halaman lama saat pathname berubah.
  const halamanTour = useRef(pathname)

  useEffect(() => {
    aktifRef.current = aktif
  }, [aktif])

  const mulaiTour = useCallback(() => {
    if (!tersedia) return

    halamanTour.current = pathname
    setLangkah(0)
    setAktif(true)
  }, [pathname, tersedia])

  const tutupTour = useCallback(() => {
    setAktif(false)
    tandaiTourSelesai(halamanTour.current)
  }, [])

  useEffect(() => {
    if (!user || pathname === '/login') {
      setAktif(false)
    }
  }, [user, pathname])

  useEffect(() => {
    if (!aktif) return
    if (pathname === halamanTour.current) return

    setAktif(false)
    tandaiTourSelesai(halamanTour.current)
  }, [aktif, pathname])

  useEffect(() => {
    if (!user || pathname === '/login') return
    if (!tersedia) return
    if (sudahMengikutiTour(pathname)) return

    const perangkat = window.matchMedia(TOUR_MOBILE_QUERY).matches
      ? 'mobile'
      : 'desktop'
    const selectorAwal = targetLangkah(daftarLangkah[0]?.target, perangkat)

    let dibatalkan = false
    let rafId: number | null = null
    let observer: MutationObserver | null = null

    const mulaiJikaSiap = () => {
      if (dibatalkan || aktifRef.current) return
      if (window.location.pathname !== pathname) return
      if (selectorAwal && !document.querySelector(selectorAwal)) return

      observer?.disconnect()
      observer = null
      halamanTour.current = pathname
      setLangkah(0)
      setAktif(true)
    }

    rafId = window.requestAnimationFrame(() => {
      rafId = null
      if (!selectorAwal || document.querySelector(selectorAwal)) {
        mulaiJikaSiap()
        return
      }
      observer = new MutationObserver(() => {
        if (document.querySelector(selectorAwal)) {
          mulaiJikaSiap()
        }
      })
      observer.observe(document.body, { childList: true, subtree: true })
    })

    return () => {
      dibatalkan = true
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      observer?.disconnect()
    }
  }, [user, pathname, tersedia, daftarLangkah])

  const value = useMemo(() => ({ mulaiTour, tersedia }), [mulaiTour, tersedia])

  return (
    <TourContext.Provider value={value}>
      {children}
      <AppTour
        aktif={aktif}
        daftarLangkah={daftarLangkah}
        langkah={langkah}
        onLangkahChange={setLangkah}
        onTutup={tutupTour}
      />
    </TourContext.Provider>
  )
}
