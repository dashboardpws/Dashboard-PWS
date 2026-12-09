import { useState } from 'react'
import type { FormEvent } from 'react'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { pinLogin, getSessionToken } from '@/lib/api/server-fns'
import { useToast } from '@/providers/toast'
import brandIcon from '@/assets/brandIcon.png'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { normalkanPin } from '@/lib/utils'
import { sisaMenit } from '@/lib/auth/pin-attempt'
import { PasswordInput, Button } from '@mantine/core'

export const Route = createFileRoute('/pin')({
  beforeLoad: async () => {
    try {
      await getSessionToken()
    } catch {
      return undefined
    }
    throw redirect({ to: '/' })
  },
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()
  const toast = useToast()
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!pin.trim()) {
      setError('PIN wajib diisi.')
      return
    }
    setBusy(true)
    try {
      const ok = await pinLogin({ data: { pin } })
      if (!ok.ok) {
        setError(
          ok.sisaLockoutMs > 0
            ? `Terlalu banyak percobaan. Coba lagi dalam ${sisaMenit(ok.sisaLockoutMs)} menit.`
            : 'PIN salah. Periksa kembali angka PIN Anda.',
        )
        return
      }
      toast('Berhasil masuk.')
      void navigate({ to: '/' })
    } catch {
      setError('Gagal masuk. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeToggle plain />
      </div>

      <main className="w-full max-w-[420px]">
        <div className="rounded-[8px] border border-line bg-surface p-8 max-sm:p-6">
          <div className="mb-7 flex items-center gap-3.5">
            <img
              src={brandIcon}
              alt="Logo Puskesmas Trajeng"
              width={52}
              height={52}
              className="h-13 w-13 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <h1 className="m-0 text-2xl font-bold leading-tight tracking-[-0.025em] text-ink-strong">
                Puskesmas Trajeng
              </h1>
              <p className="mt-0.5 text-sm text-muted">
                Dashboard PWS · Kota Pasuruan
              </p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="grid gap-5" noValidate>
            <PasswordInput
              autoFocus
              label="Masukkan PIN"
              required
              size="lg"
              inputMode="numeric"
              value={pin}
              onChange={(e) => {
                setPin(normalkanPin(e.target.value))
                setError(null)
              }}
              error={error}
              placeholder="Ketik angka PIN"
              autoComplete="off"
              maxLength={8}
              classNames={{
                input:
                  'min-h-12! rounded-[6px]! border-control! focus-within:border-accent! text-base!',
                innerInput:
                  'placeholder:text-muted-soft! placeholder:tracking-normal! text-base! tracking-[0.18em]',
              }}
              styles={{
                label: {
                  color: 'var(--color-ink)',
                  fontWeight: 600,
                  fontSize: '14px',
                  marginBottom: '6px',
                },
                innerInput: {
                  color: 'var(--color-ink-strong)',
                  caretColor: 'var(--color-ink-strong)',
                },
                input: {
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-ink-strong)',
                },
                visibilityToggle: {
                  color: 'var(--color-muted)',
                  backgroundColor: 'transparent',
                },
              }}
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={busy}
              className="min-h-12! rounded-[6px]! text-sm!"
            >
              Masuk
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
