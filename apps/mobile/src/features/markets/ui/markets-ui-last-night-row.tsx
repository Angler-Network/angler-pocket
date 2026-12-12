import { Pressable, View } from 'react-native'

import { ChangeText } from '@/components/change-text'
import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'
import type { BoardRow } from '@/features/markets/util/market-board'
import { formatChange } from '@/lib/change'
import { formatPrice, UNPRICED } from '@/lib/format'
import { TITLE_MEASURE_SLACK } from '@/lib/text-measure'

type MarketsUiLastNightRowProps = {
  row: BoardRow
  onPress: (ticker: string) => void
  /** Follow or unfollow with a long press. */
  onLongPress: (ticker: string) => void
}

/** A stock with an overnight story while the exchange is open: its move to the bell, the headline, and today's move. */
export function MarketsUiLastNightRow({ onLongPress, onPress, row }: MarketsUiLastNightRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className="gap-1 border-b border-app-hairline px-4 py-3 active:bg-app-chip"
      onLongPress={() => onLongPress(row.ticker)}
      onPress={() => onPress(row.ticker)}
      testID="last-night-row"
    >
      <View className="flex-row items-center gap-3">
        <TokenLogo logoUrl={row.token.logoUrl} size="sm" symbol={row.ticker} />
        <View className="min-w-0 flex-1">
          <Text className="text-row" weight="semibold">
            {row.ticker}
          </Text>
          <Text className="text-label text-app-muted" numberOfLines={1} weight="medium">
            {row.company}
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-label text-app-muted" weight="medium">
            By the open
          </Text>
          <ChangeText percent={row.toOpenPct} />
        </View>
      </View>
      <View className="gap-1 pl-12">
        {row.leadTitle === null ? null : (
          <Text className="text-body" numberOfLines={2} style={TITLE_MEASURE_SLACK}>
            {row.leadTitle}
          </Text>
        )}
        <Text className="text-label text-app-muted" weight="medium">
          Today {row.sessionPct === null ? UNPRICED : formatChange(row.sessionPct)}
          {row.token.priceUsd === null ? '' : ` · ${formatPrice(row.token.priceUsd)}`}
        </Text>
      </View>
    </Pressable>
  )
}
