import type { OhlcvCandle } from '@angler-pocket/shared'
import { MS_PER_SECOND } from '../core/time'

type Candles = readonly OhlcvCandle[] | ReadonlyMap<number, OhlcvCandle>

const isIndexed = (candles: Candles): candles is ReadonlyMap<number, OhlcvCandle> => 'get' in candles

/**
 * The price at an opening bell, measured on chain: the open of the 15 minute candle that starts at the bell. Candles of
 * that size start on :00, :15, :30 and :45, and a bell is always on one of them. Null when the pool has no such candle. A
 * long history is passed as a map from the start of a candle (s) to the candle.
 */
export function bellPrice(candles: Candles | null | undefined, openAt: Date): number | null {
  if (candles === null || candles === undefined) return null
  const start = openAt.getTime() / MS_PER_SECOND
  const found = isIndexed(candles) ? candles.get(start) : candles.find((candle) => candle.time === start)
  return found?.open ?? null
}
