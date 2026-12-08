import type { OhlcvCandle } from '@angler-pocket/shared'

/** `candles` holds the newest candles that start at or before `atUnixSeconds`. */
export function priceFromCandles(
  candles: readonly OhlcvCandle[],
  atUnixSeconds: number,
  stepSeconds: number,
): number | null {
  let latest: OhlcvCandle | undefined
  for (const candle of candles) {
    if (candle.time <= atUnixSeconds && (latest === undefined || candle.time > latest.time)) latest = candle
  }
  if (latest === undefined) return null
  const containsTime = atUnixSeconds < latest.time + stepSeconds
  return containsTime ? latest.open : latest.close
}
