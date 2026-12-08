import type { CoingeckoClient } from '../coingecko/client'
import { TtlCache } from '../cache'
import type { Config } from '../config'
import { buildTickerMap, type TickerMap, type TokenizedCoin } from './build'
import { ALL_ISSUERS_CATEGORY, ISSUER_CATEGORIES } from './rules'

const CACHE_KEY = 'ticker-map'

type TickerMapClient = Pick<CoingeckoClient, 'categoryCoins' | 'solanaMints'>

async function readCoins(client: TickerMapClient): Promise<TokenizedCoin[]> {
  const categories = [ALL_ISSUERS_CATEGORY, ...ISSUER_CATEGORIES]
  const lists = await Promise.all(categories.map((category) => client.categoryCoins(category)))
  const coins = new Map<string, TokenizedCoin>()
  lists.forEach((list, index) => {
    const category = categories[index]
    if (category === undefined) return
    for (const coin of list) {
      const known = coins.get(coin.id)
      if (known) coins.set(coin.id, { ...known, categories: [...known.categories, category] })
      else
        coins.set(coin.id, {
          id: coin.id,
          symbol: coin.symbol,
          name: coin.name,
          image: coin.image ?? null,
          categories: [category],
        })
    }
  })
  return [...coins.values()]
}

/** Equity ticker to tokenized stocks on Solana, built from Coingecko and kept in memory for minutes. */
export function createTickerMap(config: Config, client: TickerMapClient, now: () => number = Date.now) {
  const cache = new TtlCache<TickerMap>(config.tickerMap.ttlSeconds * 1000, now)
  return {
    get(): Promise<TickerMap> {
      return cache.load(CACHE_KEY, async () => {
        const [coins, mints] = await Promise.all([readCoins(client), client.solanaMints()])
        return buildTickerMap(coins, mints, new Date(now()))
      })
    },
  }
}

export type TickerMapService = ReturnType<typeof createTickerMap>
