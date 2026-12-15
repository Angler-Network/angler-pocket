import { Pressable, View } from 'react-native'

import { ChangeText } from '@/components/ui/data/change-text'
import { Text } from '@/components/ui/text'
import { TokenLogo } from '@/components/brand/token-logo'
import { MarketsUiGapDot } from '@/features/markets/ui/row/markets-ui-gap-dot'
import type { BoardRow } from '@/features/markets/util/board/market-board'
import { poolSizeText } from '@/features/markets/util/board/row-notes'
import { formatChange } from '@/lib/format/change'
import { formatPrice, UNPRICED } from '@/lib/format/format'
import { TITLE_MEASURE_SLACK } from '@/lib/chart/text-measure'

type MarketsUiLastNightRowProps = {
  row: BoardRow
  onPress: (ticker: string) => void
  /** Follow or unfollow with a long press. */
  onLongPress: (ticker: string) => void
}

/**
 * A stock with an overnight story while the exchange is open: its move to the bell, the headline, and today's move. A
 * smaller pool names its depth and a pool price away from the other venues has the amber dot, as on the Movers rows.
 */
export function MarketsUiLastNightRow({ onLongPress, onPress, row }: MarketsUiLastNightRowProps) {
  const poolSize = poolSizeText(row)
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
          <View className="flex-row items-center gap-1.5">
            {row.notedGapPct === null ? null : <MarketsUiGapDot />}
            <ChangeText percent={row.toOpenPct} />
          </View>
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
          {poolSize === null ? '' : ` · ${poolSize}`}
        </Text>
      </View>
    </Pressable>
  )
}
