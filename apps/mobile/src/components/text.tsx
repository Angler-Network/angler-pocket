import { cn } from 'heroui-native/utils'
import { Text as RNText, type TextProps as RNTextProps } from 'react-native'

export type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold'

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

export function Text({ className, weight = 'regular', ...props }: TextProps) {
  return <RNText className={cn('text-base text-app-ink', weightClass[weight], className)} {...props} />
}
