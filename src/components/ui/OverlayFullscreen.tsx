import type { ReactNode } from 'react'
import { useOverlayClose } from '@/hooks/use-overlay-close'

export interface OverlayFullscreenProps {
  isOpen: boolean
  onClose: () => void
  ariaLabel: string
  headerLeft: ReactNode
  headerRight: ReactNode
  children: ReactNode
}

export function OverlayFullscreen({
  isOpen,
  onClose,
  ariaLabel,
  headerLeft,
  headerRight,
  children,
}: OverlayFullscreenProps) {
  useOverlayClose(isOpen, onClose)

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-surface"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex items-center gap-2">{headerLeft}</div>
        <div className="flex items-center gap-2">{headerRight}</div>
      </div>
      <div className="flex-1 overflow-y-auto px-5 pb-8">{children}</div>
    </div>
  )
}

export function OverlayChip({ children }: { children: ReactNode }) {
  return <span className="text-xs font-medium text-muted">{children}</span>
}
