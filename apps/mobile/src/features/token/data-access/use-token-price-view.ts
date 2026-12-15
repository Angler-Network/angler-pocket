import { ohlcvTimeframeSchema } from '@angler-pocket/shared'

import { useChartTheme } from '@/features/after-hours/data-access/chart/use-chart-theme'
import { useTokenChart } from '@/features/after-hours/data-access/chart/use-token-chart'
import { change24hOf, periodChangePct } from '@/lib/chart/chart-points'
import { timeframePhrase } from '@/lib/format/timeframe-phrase'

const DAY_TIMEFRAME = ohlcvTimeframeSchema.enum['24h']

type Fallback = { priceUsd: number | null; change24hPct: number | null }

/**
 * What the price section of a token screen needs, from the chart. The move is that of the selected timeframe, as on the
 * stock screen. `fallback` is the holding the screen was opened from: its price is shown while the chart has no data, and
 * its 24 h change is the one shown for the day, so the screen agrees with the Portfolio row.
 */
export function useTokenPriceView(mint: string, fallback: Fallback) {
  const chart = useTokenChart(mint)
  const theme = useChartTheme()

  // The price: the 24 h series, else the chart that is on screen, else the value the screen was opened with.
  const restingPriceUsd = chart.dayPoints.at(-1)?.close ?? chart.points.at(-1)?.close ?? fallback.priceUsd
  // One move for the number in the header and the row, from the range on screen.
  const rangeMove =
    chart.timeframe === DAY_TIMEFRAME
      ? change24hOf(fallback.change24hPct, chart.dayPoints)
      : periodChangePct(chart.points)
  // While another range loads, the points are still those of the old one: the row stays, with no number rather than the
  // wrong one.
  const movePct = chart.isSwitching ? null : rangeMove

  return {
    isRefetching: chart.isRefetching,
    refetch: chart.refetch,
    section: {
      caption: timeframePhrase[chart.timeframe],
      movePct,
      moveLoading: chart.isSwitching,
      onRetry: chart.refetch,
      onTimeframeChange: chart.setTimeframe,
      points: chart.points,
      problem: chart.problem,
      restingPriceUsd,
      theme,
      timeframe: chart.timeframe,
    },
  }
}
