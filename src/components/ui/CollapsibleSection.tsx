import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { SectionCard } from './SectionCard'

interface CollapsibleSectionProps {
  title: string
  subtitle?: string
  defaultOpen?: boolean
  open?: boolean
  onChange?: (open: boolean) => void
  children: React.ReactNode
  className?: string
  headerClassName?: string
}

export function CollapsibleSection({
  title,
  subtitle,
  defaultOpen = false,
  open,
  onChange,
  children,
  className,
  headerClassName,
}: CollapsibleSectionProps) {
  const isControlled = open !== undefined
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const openState = isControlled ? open : uncontrolledOpen

  const toggle = () => {
    if (isControlled) onChange?.(!openState)
    else setUncontrolledOpen((o) => !o)
  }

  return (
    <SectionCard
      className={className}
      title={
        <button
          type="button"
          className={`flex min-h-10 w-full cursor-pointer items-center gap-2.5 text-left ${headerClassName ?? ''}`}
          onClick={toggle}
          aria-expanded={openState}
        >
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-muted transition-transform duration-150 ${openState ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
          <span className="font-semibold text-ink-strong">{title}</span>
        </button>
      }
      sub={subtitle}
    >
      {openState ? (
        <div className="mt-3 animate-slide-down">{children}</div>
      ) : null}
    </SectionCard>
  )
}
