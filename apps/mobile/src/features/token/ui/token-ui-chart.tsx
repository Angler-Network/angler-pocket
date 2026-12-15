import { ohlcvTimeframeSchema, type OhlcvTimeframe } from '@angler-pocket/shared'
import { memo } from 'react'
import { View } from 'react-native'

import { Card } from '@/components/ui/data/card'
import { CoingeckoAttribution } from '@/components/brand/coingecko-attribution'
import { ChartPlaceholder } from '@/components/chart/chart-placeholder'
import { PriceChart } from '@/components/chart/price-chart'
import type { PriceChartTheme } from '@/components/chart/price-chart-theme'
import { Text } from '@/components/ui/text'
import { Segmented } from '@/components/ui/chips/segmented'
import { type ChartPoint, priceRange } from '@/lib/chart/chart-points'
import { formatPrice } from '@/lib/format/format'

type TokenUiChartProps = {
  onActiveTimeChange: (time: number | null) => void
  onTimeframeChange: (timeframe: OhlcvTimeframe) => void
  /** Asks for the candles again after they failed. */
  onRetry: () => void
  /** Why there is no chart, when there is none. */
  problem: 'loading' | 'no_market' | 'unavailable' | null
  points: ChartPoint[]
  theme: PriceChartTheme
  timeframe: OhlcvTimeframe
}

const timeframeOptions = ohlcvTimeframeSchema.options.map((id) => ({ id, label: id }))

function TokenUiChartView({
  onActiveTimeChange,
  onTimeframeChange,
  onRetry,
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
          <ChartPlaceholder onRetry={onRetry} problem={problem ?? 'no_market'} />
        )}
        {range === null ? null : (
          <View className="flex-row justify-between px-4 pt-2">
            <Text className="text-caption text-app-faint">Low {formatPrice(range.low)}</Text>
            <Text className="text-caption text-app-faint">High {formatPrice(range.high)}</Text>
          </View>
        )}
      </Card>
      <Segmented label="Range" onChange={onTimeframeChange} options={timeframeOptions} value={timeframe} />
      <CoingeckoAttribution />
    </View>
  )
}

export const TokenUiChart = memo(TokenUiChartView)
