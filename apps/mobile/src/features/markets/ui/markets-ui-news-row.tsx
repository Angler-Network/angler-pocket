import type { AfterHoursItem } from '@angler-pocket/shared'
import { Pressable, View } from 'react-native'

import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'
import type { MarketPhase } from '@/features/markets/util/market-phase'
import { formatStoryMoves, formatStoryWhen } from '@/features/markets/util/news-line'
import { storyHeadline } from '@/lib/sentence-case'
import { TITLE_MEASURE_SLACK } from '@/lib/text-measure'
import { formatTimeAgo } from '@/lib/time-ago'

type MarketsUiNewsRowProps = {
  item: AfterHoursItem
  phase: MarketPhase
  /** Epoch ms for the age. */
  now: number
  onPress: (id: string) => void
}

/** A story with the price and the moves of its stock under the headline. */
export function MarketsUiNewsRow({ item, now, onPress, phase }: MarketsUiNewsRowProps) {
  const moves = formatStoryMoves(item, phase)

  return (
    <Pressable
      accessibilityRole="button"
      className="gap-2 border-b border-app-hairline px-4 py-3 active:bg-app-chip"
      onPress={() => onPress(item.id)}
      testID="story-row"
    >
      <View className="flex-row items-center gap-3">
        <TokenLogo logoUrl={item.token.logoUrl} size="sm" symbol={item.ticker} />
        <View className="min-w-0 flex-1">
          <Text className="text-row" weight="semibold">
            {item.ticker}
          </Text>
          <Text className="text-label text-app-muted" numberOfLines={1} weight="medium">
            {formatStoryWhen(item)}
          </Text>
        </View>
        <Text className="text-caption text-app-faint">{formatTimeAgo(item.publishedAt, now)}</Text>
      </View>
      <Text className="text-body" numberOfLines={2} style={TITLE_MEASURE_SLACK}>
        {storyHeadline(item)}
      </Text>
      <View>
        {moves.map((line) => (
          <Text className="text-label text-app-muted" key={line} weight="medium">
            {line}
          </Text>
        ))}
      </View>
    </Pressable>
  )
}
