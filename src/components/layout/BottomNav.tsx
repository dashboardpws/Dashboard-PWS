import { Link } from '@tanstack/react-router'
import { bottomNavItemsForUser } from '@/lib/nav/nav'
import { useAuth } from '@/providers/auth'

export function BottomNav() {
  const { user } = useAuth()
  const items = bottomNavItemsForUser(user)

  return (
    <nav
      aria-label="Navigasi bawah"
      data-tour="nav-bottom"
      className="fixed bottom-0 left-0 right-0 z-20 flex items-stretch border-t border-line bg-surface px-1 md:hidden print:hidden"
      style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}
    >
      {items.map((item) => {
        const Icon = item.Icon
        return (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === '/' }}
            className="group mx-0.5 my-1 flex min-h-13 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[6px] px-1 py-1.5 text-xs font-medium text-muted transition-colors duration-180"
            activeProps={{
              className:
                'bg-nav-active text-[var(--color-accent-ink)] font-semibold',
            }}
          >
            <Icon
              sx={{ fontSize: 21 }}
              className="group-aria-[current=page]:text-accent"
              aria-hidden="true"
            />
            <span className="w-full truncate text-center leading-tight">
              {item.shortLabel ?? item.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
