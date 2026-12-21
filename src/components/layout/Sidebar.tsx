import { Link, useNavigate } from '@tanstack/react-router'
import { Button, Group, Modal, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import {
  FileText,
  HelpCircle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { navItemsForUser } from '@/lib/nav/nav'
import type { NavItem } from '@/lib/nav/nav'
import { useAuth } from '@/providers/auth'
import { useTour } from '@/providers/tour'
import { cn } from '@/lib/utils'
import { getNavForms, onNavFormsChange } from '@/lib/nav/nav-forms-cache'
import { useNotifikasi } from '@/hooks/notifikasi/use-notifikasi'
import { FILTER_SEMUA } from '@/lib/notifikasi/ringkasan'
import type { BarisFormulirTerisi } from '@/lib/server/survey/form-runtime.server'
import ThemeToggle from '@/components/ui/ThemeToggle'
import brandIcon from '@/assets/brandIcon.png'

export interface SidebarProps {
  collapsed?: boolean
  onToggleCollapsed?: () => void
}

const LINK_KELAS =
  'group flex min-h-11 items-center rounded-[6px] px-3 py-2 text-sm font-medium text-ink-2 transition-colors duration-180 hover:bg-surface-2 hover:text-ink-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

const LINK_KELAS_TERLIPAT = 'justify-center px-0'

const AKTIF_INDUK =
  'bg-nav-active text-[var(--color-accent-ink)] font-semibold hover:bg-nav-active hover:text-[var(--color-accent-ink)]'

const NAV_LABEL_KELAS = 'block min-w-0 leading-snug'

function SidebarIcon({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex h-5 w-5 shrink-0 items-center justify-center text-muted group-aria-[current=page]:text-accent',
        className,
      )}
    >
      {children}
    </span>
  )
}

function NavItemLink({
  item,
  collapsed,
  queueCount,
  queueCritical,
}: {
  item: NavItem
  collapsed: boolean
  queueCount?: number
  queueCritical?: boolean
}) {
  const IconComponent = item.Icon

  return (
    <Link
      to={item.to}
      activeOptions={{ exact: item.to === '/' }}
      className={cn(LINK_KELAS, collapsed ? LINK_KELAS_TERLIPAT : 'gap-3')}
      activeProps={{
        className: AKTIF_INDUK,
      }}
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
    >
      <SidebarIcon>
        <IconComponent sx={{ fontSize: 19, display: 'block' }} />
      </SidebarIcon>

      {!collapsed ? (
        <>
          <span className={cn(NAV_LABEL_KELAS, 'flex-1')}>{item.label}</span>
          {queueCount && queueCount > 0 ? (
            <span
              className={cn(
                'num shrink-0 text-xs font-semibold',
                queueCritical ? 'text-danger' : 'text-warn',
              )}
              aria-label={`${queueCount} aktif`}
            >
              {queueCount > 99 ? '99+' : queueCount}
            </span>
          ) : null}
        </>
      ) : null}
    </Link>
  )
}

export function Sidebar({
  collapsed = false,
  onToggleCollapsed,
}: SidebarProps) {
  const { user, logout } = useAuth()
  const { mulaiTour, tersedia: adaTour } = useTour()
  const navigate = useNavigate()
  const [logoutOpened, { open: openLogout, close: closeLogout }] =
    useDisclosure(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  // Ambil jumlah antrean notifikasi aktif untuk ditampilkan di item nav Notifikasi
  const { ringkasan } = useNotifikasi({
    severity: FILTER_SEMUA,
    type: FILTER_SEMUA,
    region: FILTER_SEMUA,
  })

  // Form tambahan buatan admin (bukan 2 form bawaan) tetap ditampilkan langsung tanpa dropdown
  const [customForms, setCustomForms] = useState<BarisFormulirTerisi[]>([])

  const loadCustomForms = useCallback(() => {
    let cancelled = false
    getNavForms()
      .then((data) => {
        if (cancelled) return
        setCustomForms(data.filter((f) => !f.kode))
      })
      .catch(() => {
        if (cancelled) return
        setCustomForms([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const cleanup = loadCustomForms()
    const unsubscribe = onNavFormsChange(() => {
      loadCustomForms()
    })
    return () => {
      cleanup()
      unsubscribe()
    }
  }, [loadCustomForms])

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)

    try {
      await logout()
      closeLogout()
      await navigate({ to: '/login', replace: true })
    } catch (error) {
      console.error('Gagal logout:', error)
    } finally {
      setIsLoggingOut(false)
    }
  }

  const items = navItemsForUser(user)

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-screen flex-none flex-col overflow-hidden border-r border-line bg-surface transition-[width] duration-200 md:flex print:hidden',
        collapsed ? 'w-18' : 'w-[276px]',
      )}
    >
      {/* Identitas instansi lebih menonjol dibanding tautan menu */}
      <div
        className={cn(
          'flex shrink-0 items-center px-4 pb-4 pt-6',
          collapsed ? 'justify-center px-3' : 'justify-between gap-2',
        )}
      >
        <Link
          to="/"
          className={cn(
            'flex min-w-0 items-center gap-2.5 rounded-[6px] focus-visible:outline-2 focus-visible:outline-accent',
            collapsed && 'justify-center',
          )}
          title="Puskesmas Trajeng"
        >
          <img
            src={brandIcon}
            alt="Logo Puskesmas Trajeng"
            className="block h-8 w-8 shrink-0 object-contain"
          />
          {!collapsed ? (
            <div className="min-w-0">
              <div className="truncate text-[15px] font-bold leading-tight tracking-[-0.02em] text-ink-strong">
                Puskesmas Trajeng
              </div>
              <div className="truncate text-xs text-muted">Kota Pasuruan</div>
            </div>
          ) : null}
        </Link>

        {!collapsed && onToggleCollapsed ? (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Lipat menu samping"
            title="Lipat menu samping"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-muted transition-colors duration-180 hover:bg-surface-2 hover:text-ink-strong"
          >
            <PanelLeftClose size={17} strokeWidth={1.8} />
          </button>
        ) : null}
      </div>

      {collapsed && onToggleCollapsed ? (
        <div className="flex justify-center px-3 pb-2">
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Perluas menu samping"
            title="Perluas menu samping"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] text-muted transition-colors duration-180 hover:bg-surface-2 hover:text-ink-strong"
          >
            <PanelLeftOpen size={17} strokeWidth={1.8} />
          </button>
        </div>
      ) : null}

      {/* Navigasi utama: semua tombol langsung terlihat tanpa dropdown yang terlipat ulang */}
      <nav
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4 pt-2"
        aria-label="Navigasi utama"
        data-tour="nav-sidebar"
      >
        {items.map((item) => {
          const isNotifikasi = item.to === '/notifikasi'
          const node = (
            <NavItemLink
              key={item.to}
              item={item}
              collapsed={collapsed}
              queueCount={isNotifikasi ? ringkasan.total : undefined}
              queueCritical={isNotifikasi ? ringkasan.kritis > 0 : undefined}
            />
          )

          if (item.to === '/kegiatan' && customForms.length > 0) {
            return (
              <div key={item.to} className="flex flex-col gap-1">
                {node}
                {customForms.map((form) => (
                  <Link
                    key={form.formVersionId}
                    to="/isi/$formVersionId"
                    params={{ formVersionId: form.formVersionId }}
                    className={cn(
                      LINK_KELAS,
                      collapsed ? LINK_KELAS_TERLIPAT : 'gap-3',
                    )}
                    activeProps={{ className: AKTIF_INDUK }}
                    aria-label={collapsed ? form.nama : undefined}
                    title={collapsed ? form.nama : undefined}
                  >
                    <SidebarIcon>
                      <FileText size={18} strokeWidth={1.8} />
                    </SidebarIcon>
                    {!collapsed ? (
                      <span className={NAV_LABEL_KELAS}>{form.nama}</span>
                    ) : null}
                  </Link>
                ))}
              </div>
            )
          }

          return node
        })}
      </nav>

      {/* Utilitas di kaki menu samping agar kanvas bersih tanpa topbar ganda */}
      <div className="shrink-0 space-y-1 border-t border-line p-3">
        {user && !collapsed ? (
          <div className="mb-1 rounded-[6px] bg-surface-2 px-3 py-2">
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
            <div className="truncate text-[11px] text-muted">{user.email}</div>
          </div>
        ) : null}

        {adaTour ? (
          <button
            type="button"
            onClick={mulaiTour}
            aria-label="Panduan halaman ini"
            title={collapsed ? 'Panduan halaman ini' : undefined}
            className={cn(
              LINK_KELAS,
              'w-full cursor-pointer',
              collapsed ? LINK_KELAS_TERLIPAT : 'gap-3',
            )}
          >
            <SidebarIcon>
              <HelpCircle size={18} strokeWidth={1.8} />
            </SidebarIcon>
            {!collapsed ? <span>Panduan</span> : null}
          </button>
        ) : null}

        <ThemeToggle showLabel={!collapsed} fullWidth />

        <button
          type="button"
          onClick={openLogout}
          aria-label="Keluar"
          title={collapsed ? 'Keluar' : undefined}
          className={cn(
            'flex min-h-11 w-full cursor-pointer items-center rounded-[6px] text-sm font-medium text-danger transition-colors duration-180 hover:bg-danger-soft',
            collapsed ? 'justify-center px-0' : 'gap-3 px-3',
          )}
        >
          <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
          {!collapsed ? <span>Keluar</span> : null}
        </button>
      </div>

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
    </aside>
  )
}
