import type { OhlcvCandle } from '@angler-pocket/shared'
import { MS_PER_SECOND } from '../../core/time'

/**
 * The prices from the last close to now for a sparkline: the price at the close, then the close of each candle that
 * starts at or after it, thinned to at most `maxPoints` and keeping the first and the last. Candles are oldest first.
 */
export function sinceCloseSeries(
  candles: readonly OhlcvCandle[],
  lastClose: Date,
  priceAtClose: number,
  maxPoints: number,
): number[] {
  const closeSeconds = lastClose.getTime() / MS_PER_SECOND
  const prices = [
    priceAtClose,
    ...candles.filter((candle) => candle.time >= closeSeconds).map((candle) => candle.close),
  ]
  const positive = prices.filter((price) => price > 0)
  if (positive.length <= maxPoints) return positive
  const last = positive.length - 1
  return Array.from({ length: maxPoints }, (_, i) => positive[Math.round((i * last) / (maxPoints - 1))] ?? priceAtClose)
}
