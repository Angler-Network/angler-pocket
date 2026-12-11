import { View } from 'react-native'

import { Text } from '@/components/text'
import { MarketsUiRow } from '@/features/markets/ui/markets-ui-row'
import type { BoardRow } from '@/features/markets/util/market-board'

type MarketsUiFollowingProps = {
  /** The stocks the user follows or holds. */
  rows: readonly BoardRow[]
  /** What the empty list offers instead. */
  suggestions: readonly BoardRow[]
  followed: readonly string[]
  onOpen: (leadId: string) => void
  onToggleFollow: (ticker: string) => void
}

export function MarketsUiFollowing({ followed, onOpen, onToggleFollow, rows, suggestions }: MarketsUiFollowingProps) {
  if (rows.length > 0) {
    return (
      <View>
        {rows.map((row) => (
          <MarketsUiRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} row={row} />
        ))}
      </View>
    )
  }

  return (
    <View>
      <View className="gap-1 px-4 py-4">
        <Text weight="semibold">You follow no stock yet</Text>
        <Text className="text-label text-app-muted">
          Tap the star to follow a stock. Stocks you follow or hold are listed here.
        </Text>
      </View>
      {suggestions.map((row) => (
        <MarketsUiRow
          key={row.ticker}
          onPress={onOpen}
          row={row}
          star={{ isFollowed: followed.includes(row.ticker), onToggle: onToggleFollow }}
        />
      ))}
    </View>
  )
}
