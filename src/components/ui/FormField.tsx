import type { LabelHTMLAttributes, ReactNode } from 'react'
import { FieldHint } from './FieldHint'
import { cn } from '@/lib/utils'

export interface FormFieldProps extends LabelHTMLAttributes<HTMLLabelElement> {
  label: ReactNode
  required?: boolean
  hint?: ReactNode
  error?: ReactNode
  invalid?: boolean
  htmlFor?: string
  errorId?: string
}

export function FormField({
  label,
  required,
  hint,
  error,
  invalid,
  className,
  children,
  htmlFor,
  errorId,
  ...props
}: FormFieldProps) {
  return (
    <label
      htmlFor={htmlFor}
      aria-invalid={invalid}
      aria-describedby={invalid && errorId ? errorId : undefined}
      className={cn(
        // `content-start self-start` menjaga label & input tetap rata atas
        // saat field sebelahnya di satu baris grid menampilkan pesan galat.
        'grid content-start self-start gap-2 text-sm font-medium text-ink',
        invalid &&
          '[&>input]:border-[var(--color-danger)] [&>select]:border-[var(--color-danger)] [&>textarea]:border-[var(--color-danger)]',
        className,
      )}
      {...props}
    >
      <span className="flex items-center gap-1.5">
        <span>
          {label}
          {required ? <span className="text-danger"> *</span> : null}
        </span>
        {hint ? <FieldHint text={hint} /> : null}
      </span>
      {children}
      {error ? (
        <span
          id={errorId}
          role={invalid ? 'alert' : undefined}
          className={cn(
            '-mt-1 text-xs font-medium leading-snug text-danger',
            !invalid && 'hidden',
          )}
        >
          {error}
        </span>
      ) : null}
    </label>
  )
}
