import { ActivityIndicator, View } from 'react-native'

import { Card } from '@/components/card'
import { PRICE_CHART_HEIGHT, PriceChart } from '@/components/price-chart'
import type { PriceChartTheme } from '@/components/price-chart-theme'
import { Text } from '@/components/text'
import { TimeframeChips } from '@/components/timeframe-chips'
import { marketClock } from '@/config'
import type { ChartProblem } from '@/features/token/data-access/use-token-chart'
import { formatChartTime } from '@/features/after-hours/util/chart-time'
import { type StockRange, stockRange, stockRanges } from '@/features/after-hours/util/stock-range'
import type { ChartPoint } from '@/lib/chart-points'

type AfterHoursUiChartProps = {
  onActiveTimeChange: (time: number | null) => void
  onRangeChange: (range: StockRange) => void
  options: typeof stockRanges
  points: ChartPoint[]
  problem: ChartProblem | null
  range: StockRange
  /** The price of the last exchange close, marked with a dashed line. */
  closePriceUsd: number
  /** True while the line is that of the range before and the new one is on its way. */
  switching: boolean
  theme: PriceChartTheme
}

const problemText: Record<ChartProblem, string> = {
  loading: 'Loading chart',
  no_market: 'No market data for this token yet.',
  unavailable: 'The chart is unavailable. Pull down to try again.',
}

export function AfterHoursUiChart({
  closePriceUsd,
  onActiveTimeChange,
  onRangeChange,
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
          <View className="items-center justify-center gap-3" style={{ height: PRICE_CHART_HEIGHT }}>
            {problem === 'loading' ? <ActivityIndicator /> : null}
            <Text className="px-6 text-center text-label text-app-muted">{problemText[problem ?? 'no_market']}</Text>
          </View>
        )}
        {switching && drawn ? (
          <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
            <ActivityIndicator />
          </View>
        ) : null}
        {first === undefined || !drawn ? null : (
          <View className="flex-row justify-between px-4 pt-2">
            <Text className="text-caption text-app-muted">{formatChartTime(first.time, range, marketClock)}</Text>
            <Text className="text-caption text-app-muted">Now</Text>
          </View>
        )}
      </Card>
      <TimeframeChips onChange={onRangeChange} options={options} value={stockRange(range).id} />
    </View>
  )
}
