import { useState } from 'react'
import type { FormEvent } from 'react'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { Button, PasswordInput, TextInput } from '@mantine/core'
import { emailLogin, getSessionToken } from '@/lib/api/server-fns'
import { useToast } from '@/providers/toast'
import brandIcon from '@/assets/brandIcon.png'
import ThemeToggle from '@/components/ui/ThemeToggle'
import {
  isValidEmail,
  normalkanEmail,
  sisaMenit,
} from '@/lib/auth/login-policy'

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

const FIELD_CLASSNAMES = {
  input:
    'min-h-12! rounded-[6px]! border-control! focus-within:border-accent! text-base!',
  innerInput: 'placeholder:text-muted-soft! text-base!',
}

const FIELD_STYLES = {
  label: {
    color: 'var(--color-ink)',
    fontWeight: 600,
    fontSize: '14px',
    marginBottom: '6px',
  },
  input: {
    backgroundColor: 'var(--color-surface)',
    color: 'var(--color-ink-strong)',
    caretColor: 'var(--color-ink-strong)',
  },
}

const PASSWORD_STYLES = {
  ...FIELD_STYLES,
  innerInput: {
    color: 'var(--color-ink-strong)',
    caretColor: 'var(--color-ink-strong)',
  },
  visibilityToggle: {
    color: 'var(--color-muted)',
    backgroundColor: 'transparent',
  },
}

function RouteComponent() {
  const navigate = useNavigate()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setEmailError(null)
    setPasswordError(null)
    setFormError(null)

    const emailNorm = normalkanEmail(email)
    let adaGalat = false
    if (!emailNorm) {
      setEmailError('Email wajib diisi.')
      adaGalat = true
    } else if (!isValidEmail(emailNorm)) {
      setEmailError('Format email tidak valid.')
      adaGalat = true
    }

    if (!password) {
      setPasswordError('Kata sandi wajib diisi.')
      adaGalat = true
    }

    if (adaGalat) return

    setBusy(true)
    try {
      const res = await emailLogin({ data: { email: emailNorm, password } })
      if (!res.ok) {
        setFormError(
          res.sisaLockoutMs > 0
            ? `Terlalu banyak percobaan. Coba lagi dalam ${sisaMenit(res.sisaLockoutMs)} menit.`
            : 'Email atau kata sandi salah.',
        )
        return
      }
      toast('Berhasil masuk.')
      void navigate({ to: '/', replace: true })
    } catch {
      setFormError('Gagal masuk. Coba lagi.')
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

          <form onSubmit={onSubmit} className="grid gap-4" noValidate>
            {formError ? (
              <div
                role="alert"
                className="rounded-[6px] border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
              >
                {formError}
              </div>
            ) : null}

            <TextInput
              autoFocus
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              size="lg"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setEmailError(null)
                setFormError(null)
              }}
              error={emailError}
              placeholder="nama@puskesmas.id"
              classNames={{
                input:
                  'min-h-12! rounded-[6px]! border-control! focus:border-accent! placeholder:text-muted-soft! text-base!',
              }}
              styles={FIELD_STYLES}
            />

            <PasswordInput
              label="Kata sandi"
              required
              size="lg"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setPasswordError(null)
                setFormError(null)
              }}
              error={passwordError}
              placeholder="Masukkan kata sandi"
              classNames={FIELD_CLASSNAMES}
              styles={PASSWORD_STYLES}
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={busy}
              className="mt-1 min-h-12! rounded-[6px]! text-sm!"
            >
              Masuk
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
