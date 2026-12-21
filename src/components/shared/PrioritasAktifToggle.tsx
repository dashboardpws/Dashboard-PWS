import { useCallback, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useRouter } from '@tanstack/react-router'
import { usePrioritas } from '@/hooks/prioritas/use-prioritas'
import { prioritasSistem } from '@/lib/prioritas/prioritas'
import { cn } from '@/lib/utils'
import { useToast } from '@/providers/toast'

/**
 * Mengubah status aktif/nonaktif prioritas non-bawaan sekaligus menyegarkan
 * loader route aktif agar tampilan prioritas langsung sinkron.
 */
export function useTogglePrioritasAktif() {
  const router = useRouter()
  const toast = useToast()
  const { setAktif } = usePrioritas()
  const [pendingKode, setPendingKode] = useState<string | null>(null)

  const toggle = useCallback(
    async (kode: string, nama: string, aktif: boolean) => {
      setPendingKode(kode)
      try {
        await setAktif(kode, aktif)
        await router.invalidate()
        toast(
          aktif
            ? `Prioritas "${nama}" diaktifkan.`
            : `Prioritas "${nama}" dinonaktifkan.`,
        )
      } catch (e: unknown) {
        toast(
          e instanceof Error ? e.message : 'Gagal mengubah status prioritas.',
        )
      } finally {
        setPendingKode(null)
      }
    },
    [router, setAktif, toast],
  )

  return { pendingKode, toggle }
}

export interface PrioritasAktifToggleProps {
  kode: string
  nama: string
  aktif: boolean
  /** False untuk kode historis di luar master `prioritas_program` yang tidak bisa di-toggle. */
  terdaftar?: boolean
  disabled?: boolean
  onToggle: (aktif: boolean) => void
  className?: string
}

export function PrioritasAktifToggle({
  kode,
  nama,
  aktif,
  terdaftar = true,
  disabled = false,
  onToggle,
  className,
}: PrioritasAktifToggleProps) {
  if (!terdaftar || prioritasSistem(kode)) return null

  const label = aktif
    ? `Nonaktifkan prioritas ${nama}`
    : `Aktifkan prioritas ${nama}`

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onToggle(!aktif)}
      aria-label={label}
      aria-pressed={!aktif}
      title={label}
      className={cn(
        'inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        aktif
          ? 'border-control text-ink hover:bg-surface-2'
          : 'border-line bg-surface text-muted hover:border-control hover:text-ink',
        className,
      )}
    >
      {aktif ? (
        <Eye size={18} aria-hidden="true" />
      ) : (
        <EyeOff size={18} aria-hidden="true" />
      )}
    </button>
  )
}
