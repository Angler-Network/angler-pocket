import type { OhlcvTimeframe } from '@angler-pocket/shared'
import { useState } from 'react'
import { View } from 'react-native'

import type { PriceChartTheme } from '@/components/price-chart-theme'
import type { ChartProblem } from '@/features/token/data-access/use-token-chart'
import { TokenUiChart } from '@/features/token/ui/token-ui-chart'
import { TokenUiHeader } from '@/features/token/ui/token-ui-header'
import type { ChartPoint } from '@/lib/chart-points'

type TokenUiPriceSectionProps = {
  /** 24 h move in percent, or null while it is unknown. */
  change24hPct: number | null
  name: string
  /** A line under the price, for example the multiplier that the price was divided by. */
  note?: string | null
  onTimeframeChange: (timeframe: OhlcvTimeframe) => void
  points: ChartPoint[]
  problem: ChartProblem | null
  /** The price shown while no finger is on the chart. */
  restingPriceUsd: number | null
  symbol: string
  theme: PriceChartTheme
  timeframe: OhlcvTimeframe
}

/** Owns the crosshair time, so a drag re-renders the header price and nothing above it. */
export function TokenUiPriceSection({ restingPriceUsd, ...props }: TokenUiPriceSectionProps) {
  const [activeTime, setActiveTime] = useState<number | null>(null)
  const touched = activeTime === null ? undefined : props.points.find((point) => point.time === activeTime)

  return (
    <View className="gap-5">
      <TokenUiHeader
        change24hPct={props.change24hPct}
        name={props.name}
        note={props.note}
        priceUsd={touched?.close ?? restingPriceUsd}
        symbol={props.symbol}
      />
      <TokenUiChart
        onActiveTimeChange={setActiveTime}
        onTimeframeChange={props.onTimeframeChange}
        points={props.points}
        problem={props.problem}
        theme={props.theme}
        timeframe={props.timeframe}
      />
    </View>
  )
}
