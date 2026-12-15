import type { StockVenues } from '@angler-pocket/shared'

import { chunk } from '../core/chunk'
import { TtlCache } from '../core/cache'
import type { Config } from '../core/config'
import { createRefreshing } from '../core/refreshing'
import { findTokens, type TickerMap } from './build'
import { tickerKey } from './rules'
import { MAX_RWA_IDS_PER_REQUEST, type CoingeckoClient } from '../coingecko/client'
import { summarizeVenues } from '../coingecko/venues'

const MS_PER_SECOND = 1000
// The asset types of the RWA list that have tokenized stocks. A commodity can share a symbol with a stock (`bz`).
const STOCK_ASSET_TYPES: ReadonlySet<string> = new Set(['stock', 'etf'])

/**
 * The all-venue price of each mint in USD that the stock guard compares the pool price with. A mint that has none is not
 * in the map: Coingecko has no tokenized price for its stock. It throws when a read fails, for the guard to tell that
 * apart from "no price".
 */
export type ReferencePrices = (mints: readonly string[]) => Promise<Map<string, number>>

/** For demo mode and the recorder, which have no all-venue price: the depth of the pool decides alone. */
export const noReferencePrices: ReferencePrices = () => Promise.resolve(new Map<string, number>())

type RwaClient = Pick<CoingeckoClient, 'rwaList' | 'rwaPrices' | 'rwaTickers'>

/** The ticker key of each mint of the map, built once for each map. */
const tickerKeysOfMap = new WeakMap<TickerMap, ReadonlyMap<string, string>>()
function tickerKeysByMint(map: TickerMap): ReadonlyMap<string, string> {
  let keys = tickerKeysOfMap.get(map)
  if (keys === undefined) {
    keys = new Map([...map.byTicker].flatMap(([key, rows]) => rows.map((row) => [row.mint, key] as const)))
    tickerKeysOfMap.set(map, keys)
  }
  return keys
}

/**
 * The Coingecko RWA data of the tokenized stocks: their price over all tokenized venues, which is the reference of the
 * stock guard, and the venues they trade on. The RWA of a stock is found by its ticker in the RWA list that Coingecko
 * serves, at run time; a ticker that two stocks share has no RWA, and so no reference.
 */
export function createRwaReference(
  config: Config,
  client: RwaClient,
  tickerMap: { get(): Promise<TickerMap> },
  now: () => number = Date.now,
) {
  // A null entry is a stock that Coingecko has no tokenized price for; it is not asked again within the time.
  const priceCache = new TtlCache<number | null>(config.cacheTtlSeconds * MS_PER_SECOND, now)
  // A null entry is a stock whose venues could not be read: the failure is kept for the time, so a key that cannot read them
  // (or a Coingecko that is down) costs one call for each stock, not one for each request.
  const venueCache = new TtlCache<StockVenues | null>(config.afterHours.cacheTtlSeconds * MS_PER_SECOND, now)

  const idsByTicker = createRefreshing({
    label: 'RWA list',
    ttlMs: config.tickerMap.ttlSeconds * MS_PER_SECOND,
    now,
    build: async (): Promise<ReadonlyMap<string, string>> => {
      const found = new Map<string, string[]>()
      for (const { id, symbol, asset_type } of await client.rwaList()) {
        if (STOCK_ASSET_TYPES.has(asset_type))
          found.set(tickerKey(symbol), [...(found.get(tickerKey(symbol)) ?? []), id])
      }
      return new Map([...found].flatMap(([key, ids]) => (ids.length === 1 && ids[0] ? [[key, ids[0]] as const] : [])))
    },
  })

  const prices: ReferencePrices = async (mints) => {
    const [map, ids] = await Promise.all([tickerMap.get(), idsByTicker.get()])
    const keys = tickerKeysByMint(map)
    const idOfMint = new Map<string, string>()
    for (const mint of new Set(mints)) {
      const key = keys.get(mint)
      const id = key === undefined ? undefined : ids.get(key)
      if (id !== undefined) idOfMint.set(mint, id)
    }
    const missing = [...new Set(idOfMint.values())].filter((id) => priceCache.get(id) === undefined)
    for (const batch of chunk(missing, MAX_RWA_IDS_PER_REQUEST)) {
      const read = await client.rwaPrices(batch)
      for (const id of batch) priceCache.set(id, read.get(id) ?? null)
    }
    const result = new Map<string, number>()
    for (const [mint, id] of idOfMint) {
      const price = priceCache.get(id)
      if (price !== undefined && price !== null) result.set(mint, price)
    }
    return result
  }

  /**
   * The venues of a tokenized stock, or null when the ticker has no RWA or the read fails. The Demo plan cannot read them,
   * so it makes no call.
   */
  async function venues(ticker: string): Promise<StockVenues | null> {
    if (config.coingecko.plan === 'demo') return null
    if (findTokens(await tickerMap.get(), ticker).length === 0) return null
    const id = (await idsByTicker.get()).get(tickerKey(ticker))
    if (id === undefined) return null
    return venueCache.load(id, async () => {
      try {
        return summarizeVenues(await client.rwaTickers(id))
      } catch (error) {
        console.warn(`no venues for ${ticker}: ${error instanceof Error ? error.message : 'unknown error'}`)
        return null
      }
    })
  }

  return { prices, venues }
}
