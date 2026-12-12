import { cn } from '@/lib/cn'
import { Text as RNText, type TextProps as RNTextProps } from 'react-native'

type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold'

const weightClass: Record<TextWeight, string> = {
  regular: 'font-sora',
  medium: 'font-sora-medium',
  semibold: 'font-sora-semibold',
  bold: 'font-sora-bold',
}

type TextProps = RNTextProps & {
  className?: string
  weight?: TextWeight
}

// Digits of equal width everywhere, so a price or a percent in a column never changes the width of its row.
const TABULAR_NUMERALS = { fontVariant: ['tabular-nums'] } as const

export function Text({ className, style, weight = 'regular', ...props }: TextProps) {
  return (
    <RNText
      className={cn('text-body text-app-ink', weightClass[weight], className)}
      style={[TABULAR_NUMERALS, style]}
      {...props}
    />
  )
}
