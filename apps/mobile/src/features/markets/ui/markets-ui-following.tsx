import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { ListCard } from '@/components/ui/data/list-card'
import { MarketsUiMissingRow } from '@/features/markets/ui/row/markets-ui-missing-row'
import { MarketsUiRow } from '@/features/markets/ui/row/markets-ui-row'
import type { BoardRow, FollowingList } from '@/features/markets/util/board/market-board'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'

type MarketsUiFollowingProps = {
  phase: MarketPhase
  /** The stocks the user follows or holds. */
  list: FollowingList
  /** What the empty list offers instead. */
  suggestions: readonly BoardRow[]
  followed: readonly string[]
  onOpen: (ticker: string) => void
  onToggleFollow: (ticker: string) => void
}

export function MarketsUiFollowing({
  followed,
  list,
  onOpen,
  onToggleFollow,
  phase,
  suggestions,
}: MarketsUiFollowingProps) {
  if (list.rows.length > 0 || list.missing.length > 0) {
    return (
      <ListCard count={list.rows.length + list.missing.length} title="Following">
        {list.rows.map((row) => (
          <MarketsUiRow
            key={row.ticker}
            onPress={onOpen}
            phase={phase}
            row={row}
            star={{ isFollowed: followed.includes(row.ticker), onToggle: onToggleFollow }}
          />
        ))}
        {list.missing.map((ticker) => (
          <MarketsUiMissingRow isFollowed key={ticker} onToggle={onToggleFollow} ticker={ticker} />
        ))}
      </ListCard>
    )
  }

  return (
    <View>
      <View className="gap-1 px-4 py-4">
        <Text weight="semibold">You follow no stock yet</Text>
        <Text className="text-label text-app-muted">
          Tap a star below, press and hold a stock in Movers, or tap Follow on a stock. Stocks you follow or hold are
          listed here.
        </Text>
      </View>
      <ListCard title="Suggested">
        {suggestions.map((row) => (
          <MarketsUiRow
            key={row.ticker}
            onPress={onOpen}
            phase={phase}
            row={row}
            star={{ isFollowed: followed.includes(row.ticker), onToggle: onToggleFollow }}
          />
        ))}
      </ListCard>
    </View>
  )
}
