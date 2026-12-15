import { useMemo, useState } from 'react'

import type { StockSubject } from '@/features/after-hours/util/stock-subject'
import {
  headerMovePct,
  type StockRange,
  sinceClosePoints,
  stockRange,
  stockRanges,
} from '@/features/after-hours/util/market/stock-range'
import { useChartTheme } from '@/features/after-hours/data-access/chart/use-chart-theme'
import { useTokenChart } from '@/features/after-hours/data-access/chart/use-token-chart'
import { periodChangePct } from '@/lib/chart/chart-points'

/**
 * The chart of a stock and the numbers that go with it. The first range is "Since close" while the exchange is closed and
 * one day while it is open. "Since close" is cut from the hourly week; when the close is older than that week, or nothing
 * has traded since it, the chip is not offered and the day is shown.
 */
export function useStockChart(item: StockSubject) {
  const [chosen, setChosen] = useState<StockRange>(item.market.isOpen ? 'day' : 'close')
  const chart = useTokenChart(item.token.mint, stockRange(chosen).timeframe)

  const sinceClose = useMemo(
    () =>
      chosen === 'close' ? sinceClosePoints(chart.points, item.market.lastCloseAt, item.priceAtLastCloseUsd) : null,
    [chart.points, chosen, item.market.lastCloseAt, item.priceAtLastCloseUsd],
  )
  const closeUnavailable = chosen === 'close' && chart.problem === null && !chart.isSwitching && sinceClose === null
  const range = closeUnavailable ? 'day' : chosen
  const points = closeUnavailable ? chart.dayPoints : (sinceClose ?? chart.points)

  // The price in the header and the one the info sheet explains are this one point: its price and the time it was traded.
  const restingPoint = chart.dayPoints.at(-1) ?? chart.points.at(-1)
  const restingPrice = {
    priceUsd: restingPoint?.close ?? item.token.priceUsd,
    /** Unix seconds; null while the price is the one of the feed item. */
    time: restingPoint?.time ?? null,
  }
  // "Since close" is read off the price shown and the close, not the feed's own move, which can be an older read.
  const rangeChangePct = periodChangePct(points)
  const movePct = headerMovePct(range, restingPrice.priceUsd, item.priceAtLastCloseUsd, rangeChangePct)
  const theme = useChartTheme()

  return {
    isRefetching: chart.isRefetching,
    isSwitching: chart.isSwitching,
    movePct,
    rangeChangePct,
    options: closeUnavailable ? stockRanges.filter((option) => option.id !== 'close') : stockRanges,
    points,
    // With no close range the day is drawn: its own failure must show, not a load that never ends.
    problem: closeUnavailable ? chart.dayProblem : chart.problem,
    range,
    refetch: chart.refetch,
    restingPrice,
    select: (next: StockRange) => {
      setChosen(next)
      chart.setTimeframe(stockRange(next).timeframe)
    },
    theme,
  }
}
