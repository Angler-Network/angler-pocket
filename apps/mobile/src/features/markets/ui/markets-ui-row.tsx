import { Pressable, View } from 'react-native'

import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'
import { MarketsUiRowMove } from '@/features/markets/ui/markets-ui-row-move'
import { MarketsUiSparkline } from '@/features/markets/ui/markets-ui-sparkline'
import { type BoardRow, rowMove } from '@/features/markets/util/market-board'
import { gapNoteLabel, poolSizeText } from '@/features/markets/util/row-notes'
import type { MarketPhase } from '@/features/markets/util/market-phase'
import { formatPrice, UNPRICED } from '@/lib/format'
import { TITLE_MEASURE_SLACK } from '@/lib/text-measure'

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

function formatStories(count: number): string {
  return `${count} ${count === 1 ? 'story' : 'stories'}`
}

/** The amber dot of a pool price that is away from the other venues; the stock screen shows the full line. */
function GapDot({ gapPct }: { gapPct: number }) {
  return (
    <View
      accessibilityLabel={gapNoteLabel(gapPct)}
      accessible
      className="size-1.5 rounded-full bg-app-warn"
      testID="gap-dot"
    />
  )
}

/**
 * A stock of the board: ticker over company, its line since the close, price over its move. 68 dp high. A smaller pool
 * names its depth after the company, and the company name is the part that is cut when the line is too long.
 */
export function MarketsUiRow({ onLongPress, onPress, phase, row, star }: MarketsUiRowProps) {
  const poolSize = poolSizeText(row)
  return (
    <View className="h-17 flex-row items-center border-b border-app-hairline">
      <Pressable
        accessibilityRole="button"
        className="h-full min-w-0 flex-1 flex-row items-center gap-3 pl-4 active:bg-app-chip"
        onLongPress={onLongPress === undefined ? undefined : () => onLongPress(row.ticker)}
        onPress={() => onPress(row.ticker)}
        testID="board-row"
      >
        <TokenLogo logoUrl={row.token.logoUrl} size="sm" symbol={row.ticker} />
        <View className="min-w-0 flex-1">
          <Text className="text-row" weight="semibold">
            {row.ticker}
          </Text>
          <View className="flex-row">
            <Text
              className="shrink text-label text-app-muted"
              numberOfLines={1}
              style={TITLE_MEASURE_SLACK}
              weight="medium"
            >
              {row.company}
            </Text>
            {poolSize === null ? null : (
              <Text className="text-label text-app-muted" numberOfLines={1} weight="medium">
                {` · ${poolSize}`}
              </Text>
            )}
            {row.stories > 0 ? (
              <Text className="text-label text-app-brand-ink" numberOfLines={1} weight="medium">
                {` · ${formatStories(row.stories)}`}
              </Text>
            ) : null}
          </View>
        </View>
        <MarketsUiSparkline movePct={phase === 'just-closed' ? null : rowMove(row, phase)} series={row.series} />
        <View className={star === undefined ? 'items-end pr-4' : 'items-end'}>
          <Text className="text-row" weight="semibold">
            {row.token.priceUsd === null ? UNPRICED : formatPrice(row.token.priceUsd)}
          </Text>
          <View className="flex-row items-center gap-1.5">
            {row.notedGapPct === null ? null : <GapDot gapPct={row.notedGapPct} />}
            <MarketsUiRowMove phase={phase} row={row} />
          </View>
        </View>
      </Pressable>
      {star === undefined ? null : (
        <Pressable
          accessibilityLabel={`${star.isFollowed ? 'Unfollow' : 'Follow'} ${row.ticker}`}
          accessibilityRole="button"
          className="size-12 items-center justify-center"
          onPress={() => star.onToggle(row.ticker)}
          testID={`follow-${row.ticker}`}
        >
          <Icon colorClassName="accent-app-brand" name={star.isFollowed ? 'star' : 'star-outline'} size={22} />
        </Pressable>
      )}
    </View>
  )
}
