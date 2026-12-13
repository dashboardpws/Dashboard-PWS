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
        // Pesan galat diletakkan di bawah judul dan di atas kotak input, dengan
        // `grid-rows-[1fr_auto]` + `content-end` pada bagian kepala agar semua
        // kotak input dalam satu baris tetap sejajar tanpa bergeser.
        'grid h-full grid-rows-[1fr_auto] gap-1.5 text-sm font-medium text-ink',
        invalid &&
          '[&>input]:border-[var(--color-danger)] [&>select]:border-[var(--color-danger)] [&>textarea]:border-[var(--color-danger)]',
        className,
      )}
      {...props}
    >
      <span className="grid content-end gap-0.5">
        <span className="flex items-center gap-1.5">
          <span>
            {label}
            {required ? <span className="text-danger"> *</span> : null}
          </span>
          {hint ? <FieldHint text={hint} /> : null}
        </span>
        {error ? (
          <span
            id={errorId}
            role={invalid ? 'alert' : undefined}
            className={cn(
              'text-xs font-medium leading-snug text-danger',
              !invalid && 'hidden',
            )}
          >
            {error}
          </span>
        ) : null}
      </span>
      {children}
    </label>
  )
}
