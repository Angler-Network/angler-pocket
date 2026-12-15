import { View } from 'react-native'

import { Card } from '@/components/ui/data/card'
import { ChartPlaceholder } from '@/components/chart/chart-placeholder'
import { PriceChart } from '@/components/chart/price-chart'
import type { PriceChartTheme } from '@/components/chart/price-chart-theme'
import { Text } from '@/components/ui/text'
import { Segmented } from '@/components/ui/chips/segmented'
import { marketClock } from '@/config'
import type { ChartProblem } from '@/features/after-hours/data-access/chart/use-token-chart'
import { formatChartTime } from '@/features/after-hours/util/market/chart-time'
import { type StockRange, stockRange, stockRanges } from '@/features/after-hours/util/market/stock-range'
import type { ChartPoint } from '@/lib/chart/chart-points'

type AfterHoursUiChartProps = {
  onActiveTimeChange: (time: number | null) => void
  onRangeChange: (range: StockRange) => void
  /** Asks for the candles again after they failed. */
  onRetry: () => void
  options: typeof stockRanges
  points: ChartPoint[]
  problem: ChartProblem | null
  range: StockRange
  /** The price of the last exchange close, marked with a dashed line. */
  closePriceUsd: number
  /** True while the line is that of the range before and the new one is on its way: the old line is dimmed. */
  switching: boolean
  theme: PriceChartTheme
}

export function AfterHoursUiChart({
  closePriceUsd,
  onActiveTimeChange,
  onRangeChange,
  onRetry,
  options,
  points,
  problem,
  range,
  switching,
  theme,
}: AfterHoursUiChartProps) {
  const first = points[0]
  const drawn = problem === null && points.length > 1

  return (
    <View className="gap-3">
      <Card className="overflow-hidden py-3">
        {drawn ? (
          <View style={{ opacity: switching ? 0.4 : 1 }}>
            <PriceChart
              onActiveTimeChange={onActiveTimeChange}
              points={points}
              referencePriceUsd={closePriceUsd}
              theme={theme}
            />
          </View>
        ) : (
          <ChartPlaceholder onRetry={onRetry} problem={problem ?? 'no_market'} />
        )}
        {first === undefined || !drawn ? null : (
          <View className="flex-row justify-between px-4 pt-2">
            <Text className="text-caption text-app-faint">{formatChartTime(first.time, range, marketClock)}</Text>
            <Text className="text-caption text-app-faint">Now</Text>
          </View>
        )}
      </Card>
      <Segmented label="Range" onChange={onRangeChange} options={options} value={stockRange(range).id} />
    </View>
  )
}
