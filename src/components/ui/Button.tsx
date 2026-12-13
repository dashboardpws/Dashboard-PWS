import { forwardRef } from 'react'
import { Button as MantineButton } from '@mantine/core'
import type { ButtonProps as MantineButtonProps } from '@mantine/core'
import type { ButtonSize, ButtonVariant } from '@/lib/utils'
import { cn } from '@/lib/utils'

export interface ButtonProps
  extends
    Omit<MantineButtonProps, 'size' | 'variant'>,
    Omit<
      React.ButtonHTMLAttributes<HTMLButtonElement>,
      'color' | 'size' | 'style' | 'className'
    > {
  size?: ButtonSize
  variant?: ButtonVariant
  className?: string
}

const SIZE_HEIGHT: Record<ButtonSize, string> = {
  md: 'min-h-11! px-4! text-sm!',
  sm: 'min-h-11! px-3.5! text-sm!',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { size = 'md', type = 'button', variant = 'default', className, ...props },
    ref,
  ) => (
    <MantineButton
      ref={ref}
      type={type}
      size={size}
      variant={variant}
      className={cn('font-semibold shadow-none', SIZE_HEIGHT[size], className)}
      classNames={{
        inner: 'gap-2',
        label: 'flex items-center gap-2 font-semibold',
      }}
      {...props}
    />
  ),
)

Button.displayName = 'Button'
