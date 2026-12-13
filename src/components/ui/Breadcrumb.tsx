import { Fragment } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface BreadcrumbItem {
  label: string
  href?: string
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[]
  className?: string
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav
      aria-label="Navigasi jejak"
      className={cn(
        'mb-2 flex flex-wrap items-center gap-1.5 text-sm text-muted',
        className,
      )}
    >
      {items.map((item, i) => {
        const isLast = i === items.length - 1
        return (
          <Fragment key={`${item.label}-${i}`}>
            {isLast ? (
              <span className="font-medium text-ink">{item.label}</span>
            ) : (
              <a
                className="text-muted transition-colors hover:text-accent"
                href={item.href}
              >
                {item.label}
              </a>
            )}
            {!isLast ? (
              <ChevronRight
                size={14}
                className="text-muted"
                aria-hidden="true"
              />
            ) : null}
          </Fragment>
        )
      })}
    </nav>
  )
}
