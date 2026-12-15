import type { ComparisonRow } from '@angler-pocket/shared'
import { openBrowserAsync } from 'expo-web-browser'
import { Pressable, View } from 'react-native'

import { ChangeText } from '@/components/ui/data/change-text'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { Card, CardHeader } from '@/components/ui/data/card'
import { TableRow } from '@/components/ui/data/table'
import { links } from '@/config'
import {
  describeGap,
  describeHeadlineGap,
  formatPoints,
  formatWindow,
  NOT_PROOF_NOTE,
} from '@/features/after-hours/util/versions/headline-comparison'
import { formatPrice } from '@/lib/format/format'
import { formatStockSymbol } from '@/lib/market/stock-symbol'
import { formatUtcMoment } from '@/lib/market/utc-clock'

type AfterHoursUiHeadlineMarketsProps = {
  ticker: string
  rows: readonly [ComparisonRow, ComparisonRow]
  /** Move of the first row minus move of the second, in percentage points. */
  gapPp: number
  /** The close of the first candle and of the last candle of the window, ISO. */
  startAt: string
  endAt: string
  /** The time of the headline, ISO. */
  since: string
}

const MOVE_COLUMN = 'w-20 items-end'

type RowProps = { row: ComparisonRow; ticker: string; last: boolean }

function Row({ last, row, ticker }: RowProps) {
  return (
    <Pressable
      accessibilityLabel={`${row.issuerName} ${row.symbol}, open its pool`}
      accessibilityRole="link"
      className="active:bg-app-selected"
      onPress={() => void openBrowserAsync(`${links.pool}${row.poolAddress}`)}
      testID="headline-market-row"
    >
      <TableRow last={last}>
        <View className="min-w-0 flex-1 gap-1">
          <View className="flex-row items-center gap-1.5">
            <Text className="shrink text-label" numberOfLines={1} weight="semibold">
              {row.issuerName}
            </Text>
            <Icon colorClassName="accent-app-muted" name="open-outline" size={14} />
          </View>
          <Text className="text-caption text-app-muted" numberOfLines={1}>
            {`${formatStockSymbol(row.symbol, ticker)} · ${formatPrice(row.startPriceUsd)} to ${formatPrice(row.endPriceUsd)}`}
          </Text>
        </View>
        <View className={MOVE_COLUMN}>
          <ChangeText percent={row.movePct} />
        </View>
      </TableRow>
    </Pressable>
  )
}

/**
 * Two tokenized versions of the same company over the same window since the headline: the two moves side by side and
 * their difference in percentage points. Each row opens its pool. The difference is a reading of two pools, and the card
 * says that it is not proof of an arbitrage.
 */
export function AfterHoursUiHeadlineMarkets({
  endAt,
  gapPp,
  rows,
  since,
  startAt,
  ticker,
}: AfterHoursUiHeadlineMarketsProps) {
  return (
    <Card testID="headline-markets">
      <CardHeader title="Same news, two markets" meta="Solana" />
      <Text className="px-4 pt-3 text-caption text-app-muted" testID="headline-markets-headline-gap">
        {describeHeadlineGap(since, startAt)}
      </Text>
      <Text className="px-4 pt-1 text-caption text-app-muted" testID="headline-markets-window">
        {`Move over the same window for both: ${formatWindow(startAt, endAt)}`}
      </Text>
      {rows.map((row, index) => (
        <Row key={row.mint} last={index === rows.length - 1} row={row} ticker={ticker} />
      ))}
      <View className="gap-1 border-t border-app-hairline px-4 py-3">
        <Text className="text-label" testID="headline-markets-gap" weight="semibold">
          {`Difference ${formatPoints(gapPp)}`}
        </Text>
        <Text className="text-caption text-app-muted">{describeGap(rows, gapPp)}</Text>
        <Text className="text-caption text-app-muted">{NOT_PROOF_NOTE}</Text>
        <Text className="text-caption text-app-faint" testID="headline-markets-source">
          {`Pool prices from CoinGecko, as of ${formatUtcMoment(endAt)}`}
        </Text>
      </View>
    </Card>
  )
}
