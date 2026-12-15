import { Pressable, View } from 'react-native'

import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { TokenLogo } from '@/components/brand/token-logo'
import { MarketsUiGapDot } from '@/features/markets/ui/row/markets-ui-gap-dot'
import { MarketsUiRowMove } from '@/features/markets/ui/row/markets-ui-row-move'
import { MarketsUiRowNotes } from '@/features/markets/ui/row/markets-ui-row-notes'
import { MarketsUiSparkline } from '@/features/markets/ui/row/markets-ui-sparkline'
import { type BoardRow, rowMove } from '@/features/markets/util/board/market-board'
import { rowAccessibilityLabel } from '@/features/markets/util/board/row-notes'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'
import { formatPrice, UNPRICED } from '@/lib/format/format'
import { TITLE_MEASURE_SLACK } from '@/lib/chart/text-measure'

type MarketsUiRowProps = {
  row: BoardRow
  phase: MarketPhase
  /** Opens the stock screen of the ticker. */
  onPress: (ticker: string) => void
  /** Follow or unfollow with a long press, a shortcut for the star. */
  onLongPress?: (ticker: string) => void
  /** Shows a star the user can tap; omitted on the rows where Follow is not offered. */
  star?: { isFollowed: boolean; onToggle: (ticker: string) => void }
}

/**
 * A stock of the board: ticker over company, its line since the close, price over its move. At least 68 dp high, taller with large text. The stories since
 * the close and the depth of a smaller pool get a third, smaller line under the company, so neither cuts the company name;
 * that line is cut at its end on a narrow row.
 */
export function MarketsUiRow({ onLongPress, onPress, phase, row, star }: MarketsUiRowProps) {
  return (
    <View className="min-h-17 flex-row items-stretch border-b border-app-hairline">
      <Pressable
        accessibilityLabel={rowAccessibilityLabel(row, phase)}
        accessibilityRole="button"
        className="min-w-0 flex-1 flex-row items-center gap-3 py-2 pl-4 active:bg-app-chip"
        onLongPress={onLongPress === undefined ? undefined : () => onLongPress(row.ticker)}
        onPress={() => onPress(row.ticker)}
        testID="board-row"
      >
        <TokenLogo logoUrl={row.token.logoUrl} size="sm" symbol={row.ticker} />
        <View className="min-w-0 flex-1">
          <Text className="text-row" weight="semibold">
            {row.ticker}
          </Text>
          <Text className="text-label text-app-muted" numberOfLines={1} style={TITLE_MEASURE_SLACK} weight="medium">
            {row.company}
          </Text>
          <MarketsUiRowNotes row={row} />
        </View>
        <MarketsUiSparkline movePct={phase === 'just-closed' ? null : rowMove(row, phase)} series={row.series} />
        <View className={star === undefined ? 'items-end pr-4' : 'items-end'}>
          <Text className="text-row" weight="semibold">
            {row.token.priceUsd === null ? UNPRICED : formatPrice(row.token.priceUsd)}
          </Text>
          <View className="flex-row items-center gap-1.5">
            {row.notedGapPct === null ? null : <MarketsUiGapDot />}
            <MarketsUiRowMove phase={phase} row={row} />
          </View>
        </View>
      </Pressable>
      {star === undefined ? null : (
        <Pressable
          accessibilityLabel={`${star.isFollowed ? 'Unfollow' : 'Follow'} ${row.ticker}`}
          accessibilityRole="button"
          className="size-12 items-center justify-center self-center"
          onPress={() => star.onToggle(row.ticker)}
          testID={`follow-${row.ticker}`}
        >
          <Icon colorClassName="accent-app-ink" name={star.isFollowed ? 'star' : 'star-outline'} size={22} />
        </Pressable>
      )}
    </View>
  )
}
