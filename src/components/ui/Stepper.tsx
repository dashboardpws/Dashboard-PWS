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

const GRID_COLS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3 max-sm:grid-cols-1',
  4: 'grid-cols-4 max-md:grid-cols-2',
}

/* Bilah langkah menyatu untuk <= 4 tahap, atau grid rapi berbingkai untuk form panjang */
export function Stepper({ steps, className }: StepperProps) {
  if (steps.length > 4) {
    return (
      <ol
        className={cn(
          'mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4',
          className,
        )}
      >
        {steps.map((step, i) => (
          <li
            key={`${step.label}-${i}`}
            className={cn(
              'flex items-center gap-2.5 rounded-[6px] border px-3 py-2.5 text-sm font-medium',
              step.state === 'done' &&
                'border-[var(--color-accent-border)] bg-accent-light/60 text-[var(--color-accent-ink)]',
              step.state === 'now' &&
                'border-accent bg-nav-active font-semibold text-[var(--color-accent-ink)]',
              step.state === 'todo' && 'border-line bg-surface text-muted',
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

  return (
    <ol
      className={cn(
        'mt-5 grid divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-sm:divide-x-0 max-sm:divide-y',
        GRID_COLS[steps.length] ?? 'grid-cols-3',
        className,
      )}
    >
      {steps.map((step, i) => (
        <li
          key={`${step.label}-${i}`}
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
