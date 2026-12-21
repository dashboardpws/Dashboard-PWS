import { useEffect } from 'react'

export function useOverlayClose(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    // Simpan nilai sebelumnya agar overlay bertumpuk tidak mereset overflow milik overlay di bawahnya.
    const overflowAwal = window.document.body.style.overflow
    window.document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      window.document.body.style.overflow = overflowAwal
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, onClose])
}
