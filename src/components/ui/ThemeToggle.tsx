import { MoonIcon, SunIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { applyThemeMode, readThemeMode } from '@/lib/theme'
import type { ThemeMode } from '@/lib/theme'
import { useMantineColorScheme } from '@mantine/core'
import { cn } from '@/lib/utils'

export default function ThemeToggle({
  plain = false,
  showLabel = false,
  fullWidth = false,
}: {
  plain?: boolean
  showLabel?: boolean
  fullWidth?: boolean
}) {
  const [mode, setMode] = useState<ThemeMode>('light')
  const { setColorScheme } = useMantineColorScheme()

  useEffect(() => {
    const initialMode = readThemeMode()
    setMode(initialMode)
    applyThemeMode(initialMode)
    setColorScheme(initialMode)
  }, [setColorScheme])

  /**
   * Ikuti perubahan sistem hanya selama user belum memilih sendiri. Begitu
   * `theme` sudah tersimpan, pilihan toggle yang menang.
   */
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (window.localStorage.getItem('theme')) return
      const modeSistem: ThemeMode = media.matches ? 'dark' : 'light'
      setMode(modeSistem)
      applyThemeMode(modeSistem)
      setColorScheme(modeSistem)
    }

    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [setColorScheme])

  /** Status bar PWA ikut warna tema, bukan selalu putih. */
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', mode === 'dark' ? '#0e1110' : '#f5f9f7')
    }
  }, [mode])

  function toggleMode() {
    const nextMode: ThemeMode = mode === 'light' ? 'dark' : 'light'
    setMode(nextMode)
    applyThemeMode(nextMode)
    setColorScheme(nextMode)
    window.localStorage.setItem('theme', nextMode)
  }

  const label =
    mode === 'dark' ? 'Ganti ke tampilan terang' : 'Ganti ke tampilan gelap'
  const teksRingkas = mode === 'dark' ? 'Mode Terang' : 'Mode Gelap'

  return (
    <button
      type="button"
      onClick={toggleMode}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex min-h-10 cursor-pointer items-center rounded-[6px] text-sm font-medium text-ink-2 transition-colors duration-180 hover:bg-surface-2 hover:text-ink-strong focus-visible:outline-2 focus-visible:outline-accent',
        fullWidth
          ? showLabel
            ? 'min-h-11 w-full justify-start gap-3 px-3'
            : 'min-h-11 w-full justify-center px-0'
          : 'w-10 justify-center',
        plain && 'border border-control bg-surface hover:bg-surface-2',
      )}
    >
      {mode === 'dark' ? (
        <SunIcon
          size={18}
          strokeWidth={1.8}
          className="shrink-0 text-muted"
          aria-hidden="true"
        />
      ) : (
        <MoonIcon
          size={18}
          strokeWidth={1.8}
          className="shrink-0 text-muted"
          aria-hidden="true"
        />
      )}
      {showLabel ? <span>{teksRingkas}</span> : null}
    </button>
  )
}
