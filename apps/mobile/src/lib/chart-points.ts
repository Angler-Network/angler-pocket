import type { OhlcvCandle } from '@angler-pocket/shared'

export type ChartPoint = {
  /** Unix seconds. */
  time: number
  close: number
}

/** Coingecko lists candles newest first; the chart needs them oldest first, one per time, with a usable close. */
export function toChartPoints(candles: readonly OhlcvCandle[]): ChartPoint[] {
  const byTime = new Map<number, number>()
  for (const { close, time } of candles) {
    if (Number.isFinite(close) && close > 0) byTime.set(time, close)
  }
  return [...byTime.entries()].map(([time, close]) => ({ time, close })).sort((a, b) => a.time - b.time)
}

/** Move from the first to the last point in percent, or null when there is nothing to compare. */
export function periodChangePct(points: readonly ChartPoint[]): number | null {
  const first = points[0]
  const last = points[points.length - 1]
  if (first === undefined || last === undefined || points.length < 2) return null
  return ((last.close - first.close) / first.close) * 100
}

/**
 * The 24 h change a screen shows for a token: Coingecko's, as the portfolio shows it, when the screen has it; else the
 * move across the 24 h candles. Two sources would show two numbers for one token on two screens.
 */
export function change24hOf(fromPortfolio: number | null, dayPoints: readonly ChartPoint[]): number | null {
  return fromPortfolio ?? periodChangePct(dayPoints)
}

export function priceRange(points: readonly ChartPoint[]): { low: number; high: number } | null {
  if (points.length === 0) return null
  const closes = points.map((point) => point.close)
  return { low: Math.min(...closes), high: Math.max(...closes) }
}
