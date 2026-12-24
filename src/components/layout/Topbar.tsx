import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Button, Drawer, Group, Modal, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import {
  ClipboardList,
  FileText,
  HelpCircle,
  LogOut,
  Menu,
  Settings,
} from 'lucide-react'
import { NotifikasiBell } from '@/components/notifikasi/NotifikasiBell'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { getNavForms, onNavFormsChange } from '@/lib/nav/nav-forms-cache'
import type { BarisFormulirTerisi } from '@/lib/server/survey/form-runtime.server'
import { useAuth } from '@/providers/auth'
import { useTour } from '@/providers/tour'
import brandIcon from '@/assets/brandIcon.png'

export function Topbar() {
  const [drawerOpened, { open: openDrawer, close: closeDrawer }] =
    useDisclosure(false)
  const [logoutOpened, { open: openLogout, close: closeLogout }] =
    useDisclosure(false)

  const { user, logout } = useAuth()
  const { mulaiTour, tersedia: adaTour } = useTour()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [navForms, setNavForms] = useState<BarisFormulirTerisi[]>([])
  const [loadingForms, setLoadingForms] = useState(true)
  const [formsError, setFormsError] = useState(false)

  useEffect(() => {
    let active = true

    const loadForms = () => {
      void getNavForms()
        .then((forms) => {
          if (!active) return
          setNavForms(forms)
          setFormsError(false)
          setLoadingForms(false)
        })
        .catch(() => {
          if (!active) return
          setNavForms([])
          setFormsError(true)
          setLoadingForms(false)
        })
    }

    loadForms()
    const unsubscribe = onNavFormsChange(loadForms)

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)

    try {
      await logout()
      closeLogout()
      closeDrawer()
      await navigate({ to: '/login', replace: true })
    } catch (error) {
      console.error('Gagal logout:', error)
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-line bg-surface px-4 md:hidden print:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={openDrawer}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-control bg-surface text-ink transition-colors duration-180 hover:bg-surface-2"
            aria-label="Buka menu navigasi"
          >
            <Menu size={20} strokeWidth={2} aria-hidden="true" />
          </button>
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2"
            aria-label="Puskesmas Trajeng"
          >
            <img
              src={brandIcon}
              alt=""
              className="h-7 w-7 shrink-0 object-contain"
            />
            <span className="truncate text-base font-bold tracking-[-0.02em] text-ink-strong">
              PWS Trajeng
            </span>
          </Link>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <NotifikasiBell />
          <ThemeToggle />
        </div>
      </header>

      <Drawer
        opened={drawerOpened}
        onClose={closeDrawer}
        title="Puskesmas Trajeng"
        size="300px"
        padding="md"
        className="md:hidden"
        styles={{
          content: {
            backgroundColor: 'var(--color-surface)',
            color: 'var(--color-ink)',
          },
          header: {
            backgroundColor: 'var(--color-surface)',
            color: 'var(--color-ink-strong)',
            fontWeight: 700,
            borderBottom: '1px solid var(--color-line)',
          },
        }}
      >
        <div className="flex h-[calc(100vh-84px)] flex-col justify-between pt-2">
          <div className="flex flex-1 flex-col gap-1 overflow-y-auto">
            <span className="px-3 pb-1 pt-2 text-xs font-medium text-muted">
              Menu utama
            </span>

            <Link
              to="/kunjungan-rumah"
              onClick={closeDrawer}
              className="flex min-h-12 items-center gap-3 rounded-[6px] px-3 text-sm font-medium text-ink transition-colors duration-180 hover:bg-surface-2"
            >
              <ClipboardList
                size={18}
                className="text-muted"
                aria-hidden="true"
              />
              <span>Kunjungan Rumah</span>
            </Link>

            <Link
              to="/kegiatan"
              onClick={closeDrawer}
              className="flex min-h-12 items-center gap-3 rounded-[6px] px-3 text-sm font-medium text-ink transition-colors duration-180 hover:bg-surface-2"
            >
              <FileText size={18} className="text-muted" aria-hidden="true" />
              <span>Form Kegiatan Pemberdayaan</span>
            </Link>

            {!loadingForms && !formsError
              ? navForms
                  .filter((form) => !form.kode)
                  .map((form) => (
                    <Link
                      key={form.formVersionId}
                      to="/isi/$formVersionId"
                      params={{ formVersionId: form.formVersionId }}
                      onClick={closeDrawer}
                      className="flex min-h-12 items-center gap-3 rounded-[6px] px-3 text-sm font-medium text-ink transition-colors duration-180 hover:bg-surface-2"
                    >
                      <FileText
                        size={18}
                        className="shrink-0 text-muted"
                        aria-hidden="true"
                      />
                      <span className="truncate">{form.nama}</span>
                    </Link>
                  ))
              : null}

            {user?.isAdmin || adaTour ? (
              <>
                <hr className="my-2.5 border-line" />

                <span className="px-3 pb-1 text-xs font-medium text-muted">
                  Pengaturan
                </span>
              </>
            ) : null}

            {user?.isAdmin ? (
              <Link
                to="/kelola"
                onClick={closeDrawer}
                className="flex min-h-12 items-center gap-3 rounded-[6px] px-3 text-sm font-medium text-ink transition-colors duration-180 hover:bg-surface-2"
              >
                <Settings size={18} className="text-muted" aria-hidden="true" />
                <span>Kelola Aplikasi</span>
              </Link>
            ) : null}

            {adaTour ? (
              <button
                type="button"
                onClick={() => {
                  closeDrawer()
                  mulaiTour()
                }}
                className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[6px] px-3 text-left text-sm font-medium text-ink transition-colors duration-180 hover:bg-surface-2"
              >
                <HelpCircle
                  size={18}
                  className="text-muted"
                  aria-hidden="true"
                />
                <span>Panduan Halaman</span>
              </button>
            ) : null}
          </div>

          <div className="border-t border-line pt-3">
            {user ? (
              <div className="mb-2 rounded-[6px] bg-surface-2 px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-ink-strong">
                    {user.name}
                  </span>
                  {user.isAdmin ? (
                    <span className="shrink-0 rounded bg-nav-active px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-accent-ink)]">
                      Admin
                    </span>
                  ) : null}
                </div>
                <div className="truncate text-[11px] text-muted">
                  {user.email}
                </div>
                {!user.isAdmin && user.wilayah ? (
                  <div className="mt-1 truncate text-[11px] font-medium text-ink">
                    Wilayah tugas: Kel. {user.wilayah.kelurahan}
                  </div>
                ) : null}
              </div>
            ) : null}
            <button
              type="button"
              onClick={openLogout}
              className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[6px] px-3 text-sm font-semibold text-danger transition-colors duration-180 hover:bg-danger-soft"
            >
              <LogOut size={18} aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </Drawer>

      <Modal
        opened={logoutOpened}
        onClose={closeLogout}
        title="Keluar dari aplikasi?"
        centered
        size="sm"
        closeOnClickOutside={!isLoggingOut}
        closeOnEscape={!isLoggingOut}
        styles={{
          content: {
            backgroundColor: 'var(--color-surface)',
            color: 'var(--color-ink)',
            border: '1px solid var(--color-line)',
          },
          header: {
            backgroundColor: 'var(--color-surface)',
            color: 'var(--color-ink-strong)',
            fontWeight: 600,
          },
        }}
      >
        <Text size="sm" c="var(--color-muted)">
          Anda perlu masuk kembali dengan email dan kata sandi saat membuka
          aplikasi lagi.
        </Text>

        <Group justify="flex-end" mt="lg">
          <Button
            variant="default"
            size="md"
            onClick={closeLogout}
            disabled={isLoggingOut}
          >
            Batal
          </Button>
          <Button
            color="red"
            size="md"
            onClick={() => void handleLogout()}
            loading={isLoggingOut}
          >
            Ya, Keluar
          </Button>
        </Group>
      </Modal>
    </>
  )
}
