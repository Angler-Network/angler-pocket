import type { OhlcvCandle } from '@angler-pocket/shared'

import { TtlCache } from '../cache'
import type { Config } from '../config'
import type { CoingeckoClient, OhlcvQuery } from './client'
import type { Market } from './market'

const MS_PER_SECOND = 1000
const SECONDS: Record<OhlcvQuery['unit'], number> = { minute: 60, hour: 3600, day: 86_400 }
const DAY = SECONDS.day

// Finer candles for recent times, coarser ones for old times, to stay inside Coingecko's history window.
const RESOLUTIONS: readonly { maxAgeSeconds: number; unit: OhlcvQuery['unit'] }[] = [
  { maxAgeSeconds: DAY, unit: 'minute' },
  { maxAgeSeconds: 30 * DAY, unit: 'hour' },
]
const OLDEST: (typeof RESOLUTIONS)[number] = { maxAgeSeconds: Infinity, unit: 'day' }

// `candles` holds the newest candles that start at or before `atUnixSeconds`.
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

export type PriceHistory = ReturnType<typeof createPriceHistory>

export function createPriceHistory(
  config: Config,
  client: Pick<CoingeckoClient, 'poolOhlcv'>,
  market: Pick<Market, 'topPool'>,
  now = Date.now,
) {
  const cache = new TtlCache<number | null>(config.cacheTtlSeconds * MS_PER_SECOND, now)

  return {
    /** USD price of a Solana mint at a past time, from pool OHLCV. Null when unknown or when Coingecko fails. */
    async priceAt(mint: string, atUnixSeconds: number): Promise<number | null> {
      const age = now() / MS_PER_SECOND - atUnixSeconds
      const { unit } = RESOLUTIONS.find((resolution) => age <= resolution.maxAgeSeconds) ?? OLDEST
      const step = SECONDS[unit]
      const key = `${mint}:${unit}:${Math.floor(atUnixSeconds / step)}`
      const cached = cache.get(key)
      if (cached !== undefined) return cached
      try {
        const pool = await market.topPool(mint)
        if (pool === null) return null
        const candles = await client.poolOhlcv({
          pool,
          mint,
          unit,
          aggregate: 1,
          limit: 1,
          beforeTimestamp: atUnixSeconds + 1,
        })
        const price = priceFromCandles(candles, atUnixSeconds, step)
        cache.set(key, price)
        return price
      } catch (error) {
        console.warn(`price history failed: ${error instanceof Error ? error.message : 'unknown error'}`)
        return null
      }
    },
  }
}
