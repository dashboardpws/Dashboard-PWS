import { forwardRef } from 'react'
import type { InputHTMLAttributes, LabelHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface RadioCardProps extends Omit<
  LabelHTMLAttributes<HTMLLabelElement>,
  'title'
> {
  inputProps?: InputHTMLAttributes<HTMLInputElement>
  title: ReactNode
  description?: ReactNode
}

export const RadioCard = forwardRef<HTMLLabelElement, RadioCardProps>(
  ({ inputProps, title, description, className, children, ...props }, ref) => (
    <label
      ref={ref}
      className={cn(
        'grid min-h-12 cursor-pointer gap-1 rounded-[8px] border border-line bg-surface p-4 transition-colors duration-180 hover:border-control',
        'has-[:checked]:border-accent has-[:checked]:bg-accent-light',
        className,
      )}
      {...props}
    >
      <span className="flex items-center gap-2.5">
        <input
          type="radio"
          className="h-5 w-5 shrink-0 accent-accent"
          {...inputProps}
        />
        <b className="text-sm font-semibold text-ink-strong">{title}</b>
      </span>
      {description ? (
        <small className="pl-7 text-xs text-muted">{description}</small>
      ) : null}
      {children}
    </label>
  ),
)

RadioCard.displayName = 'RadioCard'
