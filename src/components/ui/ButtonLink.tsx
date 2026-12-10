import { Link } from '@tanstack/react-router'
import type { LinkProps } from '@tanstack/react-router'
import { Button as MantineButton } from '@mantine/core'
import type { ButtonVariant, ButtonSize } from '@/lib/utils'
import { cn } from '@/lib/utils'

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}

const SIZE_HEIGHT: Record<ButtonSize, string> = {
  md: 'min-h-11! px-4! text-sm!',
  sm: 'min-h-9.5! px-3! text-sm!',
}

export function ButtonLink({
  variant = 'default',
  size = 'md',
  className,
  ...link
}: ButtonLinkProps) {
  return (
    <MantineButton
      component={Link as any}
      size={size}
      variant={variant}
      className={cn('font-semibold shadow-none', SIZE_HEIGHT[size], className)}
      {...(link as Record<string, unknown>)}
    />
  )
}
