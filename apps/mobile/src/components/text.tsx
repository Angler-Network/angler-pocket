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
  /** Equal-width digits, for prices and moves that sit in a column. */
  tabular?: boolean
  weight?: TextWeight
}

const TABULAR_NUMERALS = { fontVariant: ['tabular-nums'] } as const

export function Text({ className, style, tabular = false, weight = 'regular', ...props }: TextProps) {
  return (
    <RNText
      className={cn('text-base text-app-ink', weightClass[weight], className)}
      style={tabular ? [TABULAR_NUMERALS, style] : style}
      {...props}
    />
  )
}
