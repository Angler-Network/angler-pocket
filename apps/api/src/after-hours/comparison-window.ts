import type { ComparisonClosedReason, OhlcvCandle } from '@angler-pocket/shared'

export type SharedWindow = {
  /** Unix seconds of the start of the first candle of the window. Its close is the start price. */
  startTime: number
  /** Unix seconds of the start of the last candle of the window. Its close is the end price. */
  endTime: number
  startClose: readonly [number, number]
  endClose: readonly [number, number]
}

function byTime(candles: readonly OhlcvCandle[]): Map<number, OhlcvCandle> {
  return new Map(candles.map((candle) => [candle.time, candle]))
}

/**
 * The window that two candle series share, from the first candle that closes at or after `sinceSeconds` to the latest
 * candle that both have and that has closed by `nowSeconds` (a candle that is still open has no close yet). Both series
 * must hold every candle in between, and must reach back to before the headline: otherwise the first close after it
 * could be one that the series does not have, and the answer is closed rather than a guess. Candles lie on the grid of
 * `stepSeconds` that Coingecko uses (the hour, for the hourly series).
 */
export function sharedWindow(
  first: readonly OhlcvCandle[],
  second: readonly OhlcvCandle[],
  sinceSeconds: number,
  nowSeconds: number,
  stepSeconds: number,
): SharedWindow | ComparisonClosedReason {
  const series = [byTime(first), byTime(second)] as const
  // Two candles of one time cannot both be the close of that hour: closed rather than one of them picked.
  if (series[0].size < first.length || series[1].size < second.length) return 'candle_missing'
  const reachesBack = [first, second].every((candles) => {
    const earliest = Math.min(...candles.map((candle) => candle.time))
    return earliest < sinceSeconds
  })
  if (!reachesBack) return 'candle_missing'

  const startTime = Math.ceil((sinceSeconds - stepSeconds) / stepSeconds) * stepSeconds
  if (startTime + stepSeconds > nowSeconds) return 'no_close_after_headline'

  let endTime = startTime
  for (const time of series[0].keys()) {
    if (time > endTime && time + stepSeconds <= nowSeconds && series[1].has(time)) endTime = time
  }
  if (endTime === startTime && !(series[0].has(startTime) && series[1].has(startTime))) return 'candle_missing'
  if (endTime === startTime) return 'no_close_after_headline'

  for (let time = startTime; time <= endTime; time += stepSeconds) {
    if (!series[0].has(time) || !series[1].has(time)) return 'candle_missing'
  }
  const closeAt = (time: number): [number, number] | null => {
    const closes = series.map((candles) => candles.get(time)?.close)
    const [a, b] = closes
    return a !== undefined && b !== undefined && a > 0 && b > 0 ? [a, b] : null
  }
  const startClose = closeAt(startTime)
  const endClose = closeAt(endTime)
  if (startClose === null || endClose === null) return 'candle_missing'
  return { startTime, endTime, startClose, endClose }
}
