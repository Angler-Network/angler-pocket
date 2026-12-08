import type { CoingeckoClient } from '../coingecko/client'
import type { Config } from '../config'
import { buildTickerMap, type TickerMap, type TokenizedCoin } from './build'
import { TOKENIZED_STOCK_CATEGORIES } from './rules'

const MS_PER_SECOND = 1000

type TickerMapClient = Pick<CoingeckoClient, 'categoryCoins' | 'solanaMints'>

/** The coins of every tokenized stock category, once each. */
export async function readTokenizedCoins(client: TickerMapClient): Promise<TokenizedCoin[]> {
  const lists = await Promise.all(TOKENIZED_STOCK_CATEGORIES.map((category) => client.categoryCoins(category)))
  const coins = new Map<string, TokenizedCoin>()
  for (const coin of lists.flat()) {
    if (!coins.has(coin.id))
      coins.set(coin.id, { id: coin.id, symbol: coin.symbol, name: coin.name, image: coin.image ?? null })
  }
  return [...coins.values()]
}

/**
 * Equity ticker to tokenized stocks on Solana, built from Coingecko and kept in memory for minutes. When the map is
 * older than that, the last good map is served while a new one is built, and it stays if the build fails.
 */
export function createTickerMap(config: Config, client: TickerMapClient, now: () => number = Date.now) {
  const ttlMs = config.tickerMap.ttlSeconds * MS_PER_SECOND
  let current: TickerMap | undefined
  let expiresAt = 0
  let loading: Promise<TickerMap> | undefined

  async function build(): Promise<TickerMap> {
    const [coins, mints] = await Promise.all([readTokenizedCoins(client), client.solanaMints()])
    return buildTickerMap(coins, mints, new Date(now()))
  }

  function refresh(): Promise<TickerMap> {
    loading ??= build()
      .then((map) => {
        current = map
        expiresAt = now() + ttlMs
        return map
      })
      .catch((error: unknown) => {
        if (current === undefined) throw error
        // A failed build is tried again after the same time as a good one, so a down Coingecko is not hammered.
        expiresAt = now() + ttlMs
        console.warn(`ticker map rebuild failed, serving the map of ${current.builtAt.toISOString()}:`, error)
        return current
      })
      .finally(() => {
        loading = undefined
      })
    return loading
  }

  return {
    get(): Promise<TickerMap> {
      if (current === undefined) return refresh()
      if (now() >= expiresAt) void refresh()
      return Promise.resolve(current)
    },
  }
}

export type TickerMapService = ReturnType<typeof createTickerMap>
