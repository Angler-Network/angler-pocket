import type { PropsWithChildren, ReactNode } from 'react'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

type CardProps = PropsWithChildren<{ className?: string; testID?: string }>

/** The Angler card: radius 16, one hairline, the card surface. Padding is the content's: 16, or rows that bring their own. */
export function Card({ children, className, testID }: CardProps) {
  return (
    <View
      className={cn('overflow-hidden rounded-card border border-app-hairline bg-app-card', className)}
      testID={testID}
    >
      {children}
    </View>
  )
}

type CardHeaderProps = {
  title: string
  /** Muted and tabular at the right, for example the count of the rows: "News 30". */
  meta?: string
  /** One action at the right, in place of the meta. */
  action?: ReactNode
}

/** The title row of a list card, as on the Angler news feed: title left, count or one action right, a hairline under it. */
export function CardHeader({ action, meta, title }: CardHeaderProps) {
  return (
    <View className="min-h-12 flex-row items-center justify-between gap-3 border-b border-app-hairline px-4 py-3">
      <Text accessibilityRole="header" className="flex-1 text-body" numberOfLines={1} weight="semibold">
        {title}
      </Text>
      {action ?? (meta === undefined ? null : <Text className="text-caption text-app-muted">{meta}</Text>)}
    </View>
  )
}
