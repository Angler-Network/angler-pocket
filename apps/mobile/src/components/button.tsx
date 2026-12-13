import { Button as HeroButton } from 'heroui-native/button'
import type { ComponentProps } from 'react'

import { cn } from '@/lib/cn'

type ButtonProps = ComponentProps<typeof HeroButton>

/**
 * The HeroUI button with the control radius (8, no pill) and a disabled state that is plainly off: chip grey with muted text, not the live color at half
 * strength. The label of a disabled button says why ("Needs 10 USDC").
 */
export function Button({ children, className, isDisabled = false, ...props }: ButtonProps) {
  return (
    <HeroButton
      className={cn('rounded-control', isDisabled && 'border-app-hairline bg-app-chip disabled:opacity-100', className)}
      isDisabled={isDisabled}
      {...props}
    >
      {typeof children === 'string' ? (
        <HeroButton.Label className={cn('font-sora-semibold', isDisabled && 'text-app-muted')}>
          {children}
        </HeroButton.Label>
      ) : (
        children
      )}
    </HeroButton>
  )
}

Button.Label = HeroButton.Label
