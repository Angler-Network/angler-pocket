import { chunk } from '../batch'
import { TtlCache } from '../cache'
import type { Config } from '../config'
import { MAX_ADDRESSES_PER_REQUEST, type CoingeckoClient } from './client'

const MS_PER_SECOND = 1000

/**
 * The price of each mint in USD that the stock guard compares the pool price with. A mint that has none is not in the
 * map. It never throws: a reference that cannot be read says nothing about our prices, so the guard then rests on the
 * pool depth alone.
 */
export type ReferencePrices = (mints: readonly string[]) => Promise<Map<string, number>>

/** The Coingecko coin price per share of a token. One function, so a better reference replaces it without a change to its callers. */
export function createReferencePrices(
  config: Config,
  client: Pick<CoingeckoClient, 'coinPrices'>,
  now: () => number = Date.now,
): ReferencePrices {
  // A null entry is a mint that Coingecko has no price for; it is not asked again within the time.
  const cache = new TtlCache<number | null>(config.cacheTtlSeconds * MS_PER_SECOND, now)

  return async (mints) => {
    const prices = new Map<string, number>()
    const missing: string[] = []
    for (const mint of new Set(mints)) {
      const cached = cache.get(mint)
      if (cached === undefined) missing.push(mint)
      else if (cached !== null) prices.set(mint, cached)
    }
    for (const batch of chunk(missing, MAX_ADDRESSES_PER_REQUEST)) {
      try {
        const read = await client.coinPrices(batch)
        for (const mint of batch) {
          const price = read.get(mint) ?? null
          cache.set(mint, price)
          if (price !== null) prices.set(mint, price)
        }
      } catch (error) {
        console.warn(`reference prices: not read: ${error instanceof Error ? error.message : 'unknown error'}`)
        break
      }
    }
    return prices
  }
}
