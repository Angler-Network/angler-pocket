import type { OhlcvTimeframe } from '@angler-pocket/shared'
import { useState } from 'react'
import { View } from 'react-native'

import type { PriceChartTheme } from '@/components/chart/price-chart-theme'
import type { ChartProblem } from '@/features/after-hours/data-access/chart/use-token-chart'
import { TokenUiChart } from '@/features/token/ui/token-ui-chart'
import { TokenUiHeader } from '@/features/token/ui/token-ui-header'
import type { ChartPoint } from '@/lib/chart/chart-points'

type TokenUiPriceSectionProps = {
  /** What the move is measured over, for example "past week". */
  caption: string
  /** What the wallet holds of the token, as a line; null when it holds none. */
  holding: string | null
  /** Move over the selected timeframe in percent, or null while it is unknown. */
  movePct: number | null
  /** True while the move of a new range loads: the row stays, with a dash. */
  moveLoading: boolean
  /** A line under the price, for example the multiplier that the price was divided by. */
  note?: string | null
  onTimeframeChange: (timeframe: OhlcvTimeframe) => void
  onRetry: () => void
  points: ChartPoint[]
  problem: ChartProblem | null
  /** The price shown while no finger is on the chart. */
  restingPriceUsd: number | null
  mint: string
  /** The symbol of the token; null for a token the wallet does not hold, which the header names by its mint. */
  symbol: string | null
  theme: PriceChartTheme
  timeframe: OhlcvTimeframe
}

/** Owns the crosshair time, so a drag re-renders the header price and nothing above it. */
export function TokenUiPriceSection({ restingPriceUsd, ...props }: TokenUiPriceSectionProps) {
  const [activeTime, setActiveTime] = useState<number | null>(null)
  const touched = activeTime === null ? undefined : props.points.find((point) => point.time === activeTime)

  return (
    <View className="gap-4">
      <TokenUiHeader
        caption={props.caption}
        holding={props.holding}
        moveLoading={props.moveLoading}
        movePct={props.movePct}
        note={props.note}
        priceUsd={touched?.close ?? restingPriceUsd}
        mint={props.mint}
        symbol={props.symbol}
      />
      <TokenUiChart
        onActiveTimeChange={setActiveTime}
        onRetry={props.onRetry}
        onTimeframeChange={props.onTimeframeChange}
        points={props.points}
        problem={props.problem}
        theme={props.theme}
        timeframe={props.timeframe}
      />
    </View>
  )
}
