import { useState } from 'react'
import type { FormEvent } from 'react'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { Button, PasswordInput, TextInput } from '@mantine/core'
import { login, getSessionToken } from '@/lib/api/server-fns'
import { APP_BRAND } from '@/lib/constants'
import { useToast } from '@/providers/toast'
import brandIcon from '@/assets/brandIcon.png'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { emailValid, sisaMenit } from '@/lib/auth/login-attempt'
import { invalidateNotifikasi } from '@/lib/notifikasi/notifikasi-cache'

export const Route = createFileRoute('/login')({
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

const INPUT_CLASS_NAMES = {
  input: 'border-line! focus-within:border-accent!',
  innerInput: 'placeholder:text-muted/70!',
}

const INPUT_STYLES = {
  label: {
    color: 'var(--color-ink-2)',
    fontWeight: 500,
  },
  innerInput: {
    color: 'var(--color-ink)',
    caretColor: 'var(--color-ink-2)',
  },
  input: {
    backgroundColor: 'var(--color-surface)',
    color: 'var(--color-ink)',
  },
  visibilityToggle: {
    color: 'var(--color-ink-2)',
    backgroundColor: 'transparent',
  },
}

function RouteComponent() {
  const navigate = useNavigate()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      setError('Email wajib diisi.')
      return
    }
    if (!emailValid(email)) {
      setError('Format email tidak valid.')
      return
    }
    if (!password) {
      setError('Kata sandi wajib diisi.')
      return
    }

    setBusy(true)
    try {
      const ok = await login({ data: { email, password } })
      if (!ok.ok) {
        // Jangan bedakan email tidak terdaftar vs kata sandi salah agar
        // halaman login tidak membocorkan daftar akun kader.
        setError(
          ok.sisaLockoutMs > 0
            ? `Terlalu banyak percobaan. Coba lagi dalam ${sisaMenit(ok.sisaLockoutMs)} menit.`
            : 'Email atau kata sandi salah.',
        )
        return
      }
      // Bersihkan cache notifikasi sesi sebelumnya sebelum masuk akun baru.
      invalidateNotifikasi()
      toast('Berhasil masuk. Selamat bekerja!')
      void navigate({ to: '/' })
    } catch {
      setError('Gagal masuk. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <main className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <img src={brandIcon} alt="Kunjungan Rumah" width={64} />
          <div>
            <h1 className="text-lg font-bold leading-tight text-ink">
              {APP_BRAND.name}
            </h1>
            <p className="text-xs font-semibold tracking-[0.22em] text-muted">
              {APP_BRAND.region}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-7 shadow-elev">
          <form onSubmit={onSubmit} className="grid gap-4" noValidate>
            <div>
              <h2 className="text-base font-bold text-ink">Masuk Akun Kader</h2>
              <p className="mt-0.5 text-xs text-muted">
                Gunakan email dan kata sandi akun kader Anda. Sesi berlaku 1
                jam.
              </p>
            </div>

            <TextInput
              autoFocus
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError(null)
              }}
              placeholder="nama@puskesmas.go.id"
              autoComplete="email"
              inputMode="email"
              classNames={{
                input:
                  'border-line! focus:border-accent! placeholder:text-muted/70!',
              }}
              styles={{
                label: INPUT_STYLES.label,
                input: INPUT_STYLES.input,
              }}
            />

            <PasswordInput
              label="Kata sandi"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError(null)
              }}
              placeholder="Masukkan kata sandi"
              autoComplete="current-password"
              classNames={INPUT_CLASS_NAMES}
              styles={INPUT_STYLES}
            />

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-xs font-medium text-danger"
              >
                {error}
              </p>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={busy}
              mt="xs"
            >
              Masuk
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
