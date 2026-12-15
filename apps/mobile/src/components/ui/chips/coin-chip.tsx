import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { formatChange, getChangeDirection } from '@/lib/format/change'
import { cn } from '@/lib/cn'

const arrow = { up: '↑', down: '↓', flat: '' } as const
const tone = { up: 'text-app-up', down: 'text-app-down', flat: 'text-app-muted' } as const

type CoinChipProps = {
  symbol: string
  /** The move in percent, signed; left out when it is unknown. */
  move?: number | null
}

/** The Angler coin chip: the symbol on a chip, then the move with an arrow, so the direction is never colour alone. */
export function CoinChip({ move, symbol }: CoinChipProps) {
  const direction = move === undefined || move === null ? null : getChangeDirection(move)
  return (
    <View className="h-6 flex-row items-center gap-1 self-start rounded-md bg-app-chip px-1.5">
      <Text className="text-caption" numberOfLines={1} weight="semibold">
        {symbol}
      </Text>
      {direction === null || move === undefined || move === null ? null : (
        <Text className={cn('text-caption', tone[direction])} weight="semibold">
          {arrow[direction]} {formatChange(move)}
        </Text>
      )}
    </View>
  )
}
