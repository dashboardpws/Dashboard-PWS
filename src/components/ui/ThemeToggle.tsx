import { MoonIcon, SunIcon } from 'lucide-react'
import { useEffect } from 'react'
import { applyThemeMode } from '@/lib/theme'
import type { ThemeMode } from '@/lib/theme'
import { useComputedColorScheme, useMantineColorScheme } from '@mantine/core'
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
  const { setColorScheme } = useMantineColorScheme()
  const mode = useComputedColorScheme('light', {
    getInitialValueInEffect: true,
  })

  useEffect(() => {
    applyThemeMode(mode)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', mode === 'dark' ? '#0e1110' : '#f5f9f7')
    }
  }, [mode])

  function toggleMode() {
    const nextMode: ThemeMode = mode === 'light' ? 'dark' : 'light'
    applyThemeMode(nextMode, true)
    setColorScheme(nextMode)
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
        'inline-flex min-h-11 cursor-pointer items-center rounded-[6px] text-sm font-medium text-ink-2 transition-colors duration-180 hover:bg-surface-2 hover:text-ink-strong focus-visible:outline-2 focus-visible:outline-accent',
        fullWidth
          ? showLabel
            ? 'min-h-11 w-full justify-start gap-3 px-3'
            : 'min-h-11 w-full justify-center px-0'
          : 'w-11 justify-center',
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
