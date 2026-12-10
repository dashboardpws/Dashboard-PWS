import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Step {
  label: string
  state: 'done' | 'now' | 'todo'
}

export interface StepperProps {
  steps: Step[]
  className?: string
}

/* Bilah langkah menyatu (bukan deretan tombol terpisah) mengikuti Accent Ladder */
export function Stepper({ steps, className }: StepperProps) {
  return (
    <ol
      className={cn(
        'mt-5 grid grid-cols-3 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface',
        className,
      )}
    >
      {steps.map((step, i) => (
        <li
          key={step.label}
          className={cn(
            'flex items-center gap-2.5 px-4 py-3 text-sm font-medium',
            step.state === 'done' &&
              'bg-accent-light/60 text-[var(--color-accent-ink)]',
            step.state === 'now' &&
              'bg-nav-active font-semibold text-[var(--color-accent-ink)]',
            step.state === 'todo' && 'bg-surface text-muted',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'num grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold',
              step.state === 'done' && 'bg-accent text-on-accent',
              step.state === 'now' && 'bg-accent text-on-accent',
              step.state === 'todo' && 'bg-surface-2 text-muted',
            )}
          >
            {step.state === 'done' ? (
              <Check size={14} strokeWidth={2.5} />
            ) : (
              i + 1
            )}
          </span>
          <span className="truncate">{step.label}</span>
        </li>
      ))}
    </ol>
  )
}
