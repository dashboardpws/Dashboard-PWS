import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useOverlayClose } from '@/hooks/use-overlay-close'

export interface ModalOverlayProps {
  title: ReactNode
  ariaLabel?: string
  onClose: () => void
  width?: string
  bodyClassName?: string
  children: ReactNode
  footer?: ReactNode
}

export function ModalOverlay({
  title,
  ariaLabel,
  onClose,
  width = 'max-w-120',
  bodyClassName,
  children,
  footer,
}: ModalOverlayProps) {
  useOverlayClose(true, onClose)

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel ?? (typeof title === 'string' ? title : undefined)}
    >
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div
        className={cn(
          'relative max-h-[85vh] max-md:max-w-full w-full overflow-auto rounded-xl border border-line bg-surface p-4 shadow-elev',
          width,
        )}
      >
        <div className="text-sm font-bold text-ink">{title}</div>
        <div className={bodyClassName}>{children}</div>
        {footer ? (
          <div className="mt-4 flex flex-wrap justify-end gap-2">{footer}</div>
        ) : null}
      </div>
    </div>
  )
}

export function Angka({
  label,
  value,
}: {
  label: string
  value: number | string
}) {
  return (
    <div className="rounded-lg border border-line bg-surface-2 px-2.5 py-2">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className="text-sm font-bold text-ink">{value}</div>
    </div>
  )
}
