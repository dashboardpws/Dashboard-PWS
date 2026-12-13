import { useId } from 'react'
import { Camera } from 'lucide-react'

export interface DropZoneProps {
  onFiles?: (files: File[]) => void
  title?: string
  hint?: string
}

export function DropZone({
  onFiles,
  title = 'Pilih atau ambil foto',
  hint = 'JPG atau PNG, maks. 2 MB per foto',
}: DropZoneProps) {
  const id = useId()
  return (
    <>
      <label
        htmlFor={id}
        className="mt-3 flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-control bg-surface-warm p-5 text-center transition-colors hover:border-accent hover:bg-accent-light/40"
      >
        <Camera size={22} className="text-accent" aria-hidden="true" />
        <span className="text-sm font-semibold text-accent">{title}</span>
        {hint ? <p className="text-[13px] text-muted">{hint}</p> : null}
      </label>
      <input
        id={id}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          onFiles?.(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
    </>
  )
}
