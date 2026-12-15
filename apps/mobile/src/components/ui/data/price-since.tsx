import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { formatChange, getChangeDirection } from '@/lib/format/change'
import { cn } from '@/lib/cn'

const tone = { up: 'text-app-up', down: 'text-app-down', flat: 'text-app-muted' } as const

type PriceSinceProps = {
  /** The move in percent, signed. */
  changePct: number
  /** What the move is since, in muted words after it: "since the news", "since Fri close". */
  since: string
}

/** How the market moved since a moment, as Angler News shows it under a headline: "+0.09% since the news". */
export function PriceSince({ changePct, since }: PriceSinceProps) {
  return (
    <View className="flex-row items-center gap-1">
      <Text className={cn('text-caption', tone[getChangeDirection(changePct)])} weight="semibold">
        {formatChange(changePct)}
      </Text>
      <Text className="text-caption text-app-muted">{since}</Text>
    </View>
  )
}
