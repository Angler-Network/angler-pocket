import { ohlcvTimeframeSchema, type OhlcvTimeframe } from '@angler-pocket/shared'
import { useMemo, useState } from 'react'

import { NOT_FOUND } from '@/features/token/data-access/token-query-retry'
import { useTokenOhlcv } from '@/features/token/data-access/use-token-ohlcv'
import { type ChartPoint, toChartPoints } from '@/lib/chart-points'

const DEFAULT_TIMEFRAME = ohlcvTimeframeSchema.enum['24h']

export type ChartProblem = 'loading' | 'no_market' | 'unavailable'

type Series = { points: ChartPoint[]; problem: ChartProblem | null }

function useSeries(mint: string, timeframe: OhlcvTimeframe) {
  const query = useTokenOhlcv(mint, timeframe)
  const { data, error } = query
  const series = useMemo<Series>(() => {
    if (data !== undefined) return { points: toChartPoints(data), problem: null }
    if (error === null) return { points: [], problem: 'loading' }
    const missing = error.error.kind === 'http' && error.error.status === NOT_FOUND
    return { points: [], problem: missing ? 'no_market' : 'unavailable' }
  }, [data, error])
  return { ...series, refetch: query.refetch, isRefetching: query.isRefetching }
}

/** The chart for the chosen timeframe, plus the 24 h series the header always shows its price and change from. */
export function useTokenChart(mint: string) {
  const [timeframe, setTimeframe] = useState<OhlcvTimeframe>(DEFAULT_TIMEFRAME)
  const selected = useSeries(mint, timeframe)
  const day = useSeries(mint, DEFAULT_TIMEFRAME)

  return {
    dayPoints: day.points,
    isRefetching: selected.isRefetching,
    points: selected.points,
    problem: selected.problem,
    refetch: () => void Promise.all([selected.refetch(), day.refetch()]),
    setTimeframe,
    timeframe,
  }
}
