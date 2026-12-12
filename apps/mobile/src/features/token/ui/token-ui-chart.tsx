import { ohlcvTimeframeSchema, type OhlcvTimeframe } from '@angler-pocket/shared'
import { memo } from 'react'
import { ActivityIndicator, View } from 'react-native'

import { Card } from '@/components/card'
import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { PRICE_CHART_HEIGHT, PriceChart } from '@/components/price-chart'
import type { PriceChartTheme } from '@/components/price-chart-theme'
import { Text } from '@/components/text'
import { TimeframeChips } from '@/components/timeframe-chips'
import { type ChartPoint, priceRange } from '@/lib/chart-points'
import { formatPrice } from '@/lib/format'

type TokenUiChartProps = {
  onActiveTimeChange: (time: number | null) => void
  onTimeframeChange: (timeframe: OhlcvTimeframe) => void
  /** Why there is no chart, when there is none. */
  problem: 'loading' | 'no_market' | 'unavailable' | null
  points: ChartPoint[]
  theme: PriceChartTheme
  timeframe: OhlcvTimeframe
}

const timeframeOptions = ohlcvTimeframeSchema.options.map((id) => ({ id, label: id }))

const problemText: Record<NonNullable<TokenUiChartProps['problem']>, string> = {
  loading: 'Loading chart',
  no_market: 'No market data for this token yet.',
  unavailable: 'The chart is unavailable. Pull down to try again.',
}

function TokenUiChartView({
  onActiveTimeChange,
  onTimeframeChange,
  points,
  problem,
  theme,
  timeframe,
}: TokenUiChartProps) {
  const range = priceRange(points)

  return (
    <View className="gap-3">
      <Card className="overflow-hidden py-3">
        {problem === null && points.length > 1 ? (
          <PriceChart onActiveTimeChange={onActiveTimeChange} points={points} theme={theme} />
        ) : (
          <View className="items-center justify-center gap-3" style={{ height: PRICE_CHART_HEIGHT }}>
            {problem === 'loading' ? <ActivityIndicator /> : null}
            <Text className="px-6 text-center text-label text-app-muted">{problemText[problem ?? 'no_market']}</Text>
          </View>
        )}
        {range === null ? null : (
          <View className="flex-row justify-between px-4 pt-2">
            <Text className="text-caption text-app-faint">Low {formatPrice(range.low)}</Text>
            <Text className="text-caption text-app-faint">High {formatPrice(range.high)}</Text>
          </View>
        )}
      </Card>
      <TimeframeChips onChange={onTimeframeChange} options={timeframeOptions} value={timeframe} />
      <CoingeckoAttribution />
    </View>
  )
}

export const TokenUiChart = memo(TokenUiChartView)
