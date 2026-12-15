import { ohlcvTimeframeSchema, type OhlcvTimeframe } from '@angler-pocket/shared'
import { useMemo, useState } from 'react'

import { isNotFound } from '@/features/after-hours/data-access/chart/token-query-retry'
import { useTokenOhlcv } from '@/features/after-hours/data-access/chart/use-token-ohlcv'
import { type ChartPoint, toChartPoints } from '@/lib/chart/chart-points'

const DEFAULT_TIMEFRAME = ohlcvTimeframeSchema.enum['24h']

export type ChartProblem = 'loading' | 'no_market' | 'unavailable'

type Series = { points: ChartPoint[]; problem: ChartProblem | null }

function useSeries(mint: string, timeframe: OhlcvTimeframe) {
  const query = useTokenOhlcv(mint, timeframe)
  const { data, error } = query
  const series = useMemo<Series>(() => {
    if (data !== undefined) return { points: toChartPoints(data), problem: null }
    if (error === null) return { points: [], problem: 'loading' }
    return { points: [], problem: isNotFound(error) ? 'no_market' : 'unavailable' }
  }, [data, error])
  return {
    ...series,
    isPlaceholder: query.isPlaceholderData,
    isRefetching: query.isRefetching,
    refetch: query.refetch,
  }
}

/** The chart for the chosen timeframe, plus the 24 h series the header always shows its price and change from. */
export function useTokenChart(mint: string, initialTimeframe: OhlcvTimeframe = DEFAULT_TIMEFRAME) {
  const [timeframe, setTimeframe] = useState<OhlcvTimeframe>(initialTimeframe)
  const selected = useSeries(mint, timeframe)
  const day = useSeries(mint, DEFAULT_TIMEFRAME)

  return {
    dayPoints: day.points,
    /** Why the 24 h series is missing, when it is. */
    dayProblem: day.problem,
    /** True while the points on screen are those of the range before, until the new range arrives. */
    isSwitching: selected.isPlaceholder,
    isRefetching: selected.isRefetching,
    points: selected.points,
    problem: selected.problem,
    refetch: () => void Promise.all([selected.refetch(), day.refetch()]),
    setTimeframe,
    timeframe,
  }
}
