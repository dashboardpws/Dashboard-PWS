import { useCallback, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useRouter } from '@tanstack/react-router'
import { setPrioritasProgramAktif } from '@/lib/api/server-fns'
import { prioritasSistem } from '@/lib/prioritas/prioritas'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth'
import { useToast } from '@/providers/toast'

export function useTogglePrioritasAktif() {
  const router = useRouter()
  const toast = useToast()
  const [pendingKode, setPendingKode] = useState<string | null>(null)

  const toggle = useCallback(
    async (kode: string, nama: string, aktif: boolean): Promise<boolean> => {
      setPendingKode(kode)
      try {
        await setPrioritasProgramAktif({ data: { kode, aktif } })
        await router.invalidate()
        toast(
          aktif
            ? `Prioritas "${nama}" diaktifkan untuk semua pengguna.`
            : `Prioritas "${nama}" dinonaktifkan untuk semua pengguna.`,
        )
        return true
      } catch (e: unknown) {
        toast(
          e instanceof Error ? e.message : 'Gagal mengubah status prioritas.',
        )
        return false
      } finally {
        setPendingKode(null)
      }
    },
    [router, toast],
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
  const { user } = useAuth()
  // Endpoint `setPrioritasProgramAktif` khusus admin; sembunyikan tombol dari kader agar tidak memicu galat 403.
  if (!user?.isAdmin || !terdaftar || prioritasSistem(kode)) return null

  const judulTooltip = aktif
    ? `Nonaktifkan prioritas ${nama} untuk semua pengguna`
    : `Aktifkan prioritas ${nama} untuk semua pengguna`

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onToggle(!aktif)}
      aria-label={`Status global prioritas ${nama}`}
      aria-pressed={aktif}
      title={judulTooltip}
      className={cn(
        'inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-50',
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
