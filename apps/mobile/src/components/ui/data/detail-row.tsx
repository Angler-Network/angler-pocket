import type { PropsWithChildren, ReactNode } from 'react'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

const valueTone = { ink: 'text-app-ink', warn: 'text-app-warn', muted: 'text-app-faint' } as const

type DetailRowProps = {
  label: string
  /** Text, or a node such as a coloured move. */
  value: ReactNode
  tone?: keyof typeof valueTone
  testID?: string
}

/** A key-value line of the Angler Trade swap card: 12 px, the label muted on the left, the value on the right, tabular. */
export function DetailRow({ label, testID, tone = 'ink', value }: DetailRowProps) {
  return (
    <View className="min-h-5 flex-row items-center justify-between gap-2" testID={testID}>
      <Text className="text-caption text-app-muted">{label}</Text>
      {typeof value === 'string' ? (
        <Text className={cn('min-w-0 shrink text-right text-caption', valueTone[tone])} numberOfLines={1}>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  )
}

/** The box around the detail lines of a quote: radius 12, one hairline, 10 in, 4 between the lines. */
export function DetailBox({ children, testID }: PropsWithChildren<{ testID?: string }>) {
  return (
    <View className="gap-1 rounded-inset border border-app-hairline p-2.5" testID={testID}>
      {children}
    </View>
  )
}
