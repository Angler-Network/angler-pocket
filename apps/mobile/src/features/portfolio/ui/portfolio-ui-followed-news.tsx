import type { AfterHoursItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/ui/card'
import { Text } from '@/components/text'
import { MarketsUiNewsRow } from '@/features/markets/ui/markets-ui-news-row'
import type { MarketPhase } from '@/features/markets/util/market-phase'

type PortfolioUiFollowedNewsProps = {
  /** Newest first. */
  items: readonly AfterHoursItem[]
  /** How many stocks the user follows. */
  followedCount: number
  phase: MarketPhase
  /** Epoch ms for the ages. */
  now: number
  onOpen: (id: string) => void
}

/** What a wallet with no holdings reads instead of the news about them: the stories of the stocks it follows. */
export function PortfolioUiFollowedNews({ followedCount, items, now, onOpen, phase }: PortfolioUiFollowedNewsProps) {
  if (items.length === 0) {
    return (
      <Card className="p-4">
        <Text className="text-label text-app-muted">
          {followedCount === 0
            ? 'Follow a stock and its news shows here.'
            : 'No news about the stocks you follow right now.'}
        </Text>
      </Card>
    )
  }
  return (
    <Card className="overflow-hidden">
      <View>
        {items.map((item) => (
          <MarketsUiNewsRow item={item} key={item.id} now={now} onPress={onOpen} phase={phase} />
        ))}
      </View>
    </Card>
  )
}
