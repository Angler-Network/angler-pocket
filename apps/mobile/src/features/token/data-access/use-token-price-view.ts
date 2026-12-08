import { useChartTheme } from '@/features/token/data-access/use-chart-theme'
import { useTokenChart } from '@/features/token/data-access/use-token-chart'
import { periodChangePct } from '@/lib/chart-points'

type Fallback = { priceUsd: number | null; change24hPct: number | null }

/** What the price section of a token screen needs, from the chart; `fallback` is shown while the chart has no data. */
export function useTokenPriceView(mint: string, fallback: Fallback) {
  const chart = useTokenChart(mint)
  const change = periodChangePct(chart.points)
  const theme = useChartTheme(change !== null && change < 0 ? 'down' : 'up')

  // Fallbacks, in order: the 24 h series, the chart that is on screen, the value the screen was opened with.
  const restingPriceUsd = chart.dayPoints.at(-1)?.close ?? chart.points.at(-1)?.close ?? fallback.priceUsd
  const change24hPct = periodChangePct(chart.dayPoints) ?? fallback.change24hPct

  return {
    isRefetching: chart.isRefetching,
    refetch: chart.refetch,
    section: {
      change24hPct,
      onTimeframeChange: chart.setTimeframe,
      points: chart.points,
      problem: chart.problem,
      restingPriceUsd,
      theme,
      timeframe: chart.timeframe,
    },
  }
}
