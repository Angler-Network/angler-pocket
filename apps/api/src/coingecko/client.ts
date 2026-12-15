import type { OhlcvCandle } from '@angler-pocket/shared'
import type { z } from 'zod'

import type { Config } from '../core/config'
import { fetchJson, type Fetch } from '../core/upstream'
import { coingeckoCalls } from './usage'
import {
  assetPlatformsSchema,
  candleFromRow,
  coinPricesSchema,
  categoryCoinsSchema,
  coinPlatformsSchema,
  ohlcvResponseSchema,
  rwaListSchema,
  rwaMarketRowSchema,
  rwaMarketsSchema,
  rwaTickersSchema,
  tokenPriceResponseSchema,
  tokenPoolsSchema,
  tokensMultiResponseSchema,
} from './schemas'

const SERVICE = 'coingecko'
export const NETWORK = 'solana'
// Documented per-request limit of the free plans.
export const MAX_ADDRESSES_PER_REQUEST = 30
// The largest page of /rwas/markets: up to this many RWA ids in one request.
export const MAX_RWA_IDS_PER_REQUEST = 250
// /rwas/{id}/tickers pages hold this many tickers; a stock is read page by page until a short one.
const RWA_TICKERS_PAGE_SIZE = 100
const MAX_RWA_TICKER_PAGES = 10
// The largest page of /coins/markets; a category is read page by page until a short one.
const MARKETS_PAGE_SIZE = 250
const MAX_CATEGORY_PAGES = 20
// The key of Solana in the `platforms` of a coin.
const SOLANA_PLATFORM = 'solana'

export type OhlcvQuery = {
  pool: string
  mint: string
  unit: 'minute' | 'hour' | 'day'
  aggregate: number
  limit: number
  beforeTimestamp?: number
}

export type CoingeckoClient = ReturnType<typeof createCoingeckoClient>

/** One authenticated GET against the configured Coingecko host, validated with `schema`. */
export function createCoingeckoGet(config: Config, fetchImpl: Fetch) {
  const { baseUrl, apiKey, keyHeader, usageLogSeconds } = config.coingecko
  const headers = new Headers({ accept: 'application/json' })
  if (apiKey !== undefined) headers.set(keyHeader, apiKey)

  return function get<T>(path: string, schema: z.ZodType<T>, params: Record<string, string | number> = {}) {
    if (usageLogSeconds > 0) coingeckoCalls.record(path)
    const url = new URL(`${baseUrl.replace(/\/$/, '')}${path}`)
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value))
    return fetchJson({
      fetchImpl,
      service: SERVICE,
      url,
      init: { headers },
      schema,
      timeoutMs: config.upstreamTimeoutMs,
    })
  }
}

export function createCoingeckoClient(config: Config, fetchImpl: Fetch) {
  const get = createCoingeckoGet(config, fetchImpl)

  function assertBatch(mints: readonly string[]) {
    if (mints.length > MAX_ADDRESSES_PER_REQUEST) throw new Error('too many addresses for one Coingecko request')
  }

  return {
    async tokenPrices(mints: readonly string[]) {
      assertBatch(mints)
      const response = await get(
        `/onchain/simple/networks/${NETWORK}/token_price/${mints.join(',')}`,
        tokenPriceResponseSchema,
        { include_24hr_price_change: 'true', include_total_reserve_in_usd: 'true' },
      )
      return response.data.attributes
    },

    /** Every real world asset with its id, symbol and type. One request. */
    async rwaList() {
      return get('/rwas/list', rwaListSchema)
    },

    /** The price of each RWA over all its tokenized venues, by RWA id; an id with no price is not in the map. */
    async rwaPrices(ids: readonly string[]): Promise<Map<string, number>> {
      if (ids.length > MAX_RWA_IDS_PER_REQUEST) throw new Error('too many ids for one Coingecko request')
      const rows = await get('/rwas/markets', rwaMarketsSchema, {
        ids: ids.join(','),
        per_page: MAX_RWA_IDS_PER_REQUEST,
      })
      const prices = new Map<string, number>()
      for (const raw of rows) {
        const row = rwaMarketRowSchema.safeParse(raw)
        if (!row.success) {
          console.warn('Coingecko sent an RWA market row that breaks its contract, it is left out')
          continue
        }
        const price = row.data.tokenized_market_data?.current_price
        if (typeof price === 'number' && price > 0) prices.set(row.data.id, price)
      }
      return prices
    },

    /** Every ticker of an RWA on every venue, page by page. Needs the Basic plan or above: the Demo plan answers 401. */
    async rwaTickers(id: string) {
      const tickers = []
      for (let page = 1; page <= MAX_RWA_TICKER_PAGES; page++) {
        const read = await get(`/rwas/${encodeURIComponent(id)}/tickers`, rwaTickersSchema, { page })
        tickers.push(...read.tickers)
        if (read.tickers.length < RWA_TICKERS_PAGE_SIZE) return tickers
      }
      console.warn(`the RWA ${id} has more than ${MAX_RWA_TICKER_PAGES} pages of tickers, the rest is not read`)
      return tickers
    },

    async tokenInfos(mints: readonly string[]) {
      assertBatch(mints)
      const response = await get(
        `/onchain/networks/${NETWORK}/tokens/multi/${mints.join(',')}`,
        tokensMultiResponseSchema,
        { include: 'top_pools' },
      )
      return { tokens: response.data, pools: response.included ?? [] }
    },

    /** Every coin of a Coingecko category, by market cap. */
    async categoryCoins(category: string) {
      const coins = []
      for (let page = 1; page <= MAX_CATEGORY_PAGES; page++) {
        const rows = await get('/coins/markets', categoryCoinsSchema, {
          vs_currency: 'usd',
          category,
          order: 'market_cap_desc',
          per_page: MARKETS_PAGE_SIZE,
          page,
        })
        coins.push(...rows)
        if (rows.length < MARKETS_PAGE_SIZE) return coins
      }
      console.warn(`Coingecko category ${category} has more than ${MAX_CATEGORY_PAGES} pages, the rest is not read`)
      return coins
    },

    /** The Solana mint of each coin that has one, by Coingecko coin id. One request for all coins. */
    async solanaMints(): Promise<Map<string, string>> {
      const coins = await get('/coins/list', coinPlatformsSchema, { include_platform: 'true' })
      const mints = new Map<string, string>()
      for (const coin of coins) {
        const mint = coin.platforms?.[SOLANA_PLATFORM]
        if (mint) mints.set(coin.id, mint)
      }
      return mints
    },

    /** The Coingecko coin id of the native coin of the network (`solana`), or null when Coingecko names none. */
    async nativeCoinId(): Promise<string | null> {
      const platforms = await get('/asset_platforms', assetPlatformsSchema)
      return platforms.find((platform) => platform.id === NETWORK)?.native_coin_id ?? null
    },

    /** The price in USD of a coin over all its markets and its change over 24 hours in percent. */
    async coinPrice(id: string): Promise<{ priceUsd: number; change24hPct: number | null } | null> {
      const prices = await get('/simple/price', coinPricesSchema, {
        ids: id,
        vs_currencies: 'usd',
        include_24hr_change: 'true',
      })
      const price = prices[id]
      if (price?.usd === undefined) return null
      return { priceUsd: price.usd, change24hPct: price.usd_24h_change ?? null }
    },

    /** The pools of a token with the most volume over 24 hours: the first page. */
    async tokenPools(mint: string) {
      const response = await get(`/onchain/networks/${NETWORK}/tokens/${mint}/pools`, tokenPoolsSchema, {
        sort: 'h24_volume_usd_desc',
      })
      return response.data
    },

    async poolOhlcv({ pool, mint, unit, aggregate, limit, beforeTimestamp }: OhlcvQuery): Promise<OhlcvCandle[]> {
      const response = await get(`/onchain/networks/${NETWORK}/pools/${pool}/ohlcv/${unit}`, ohlcvResponseSchema, {
        aggregate,
        limit,
        currency: 'usd',
        include_empty_intervals: 'true',
        token: mint,
        ...(beforeTimestamp === undefined ? {} : { before_timestamp: beforeTimestamp }),
      })
      return response.data.attributes.ohlcv_list.map((row) => candleFromRow(row)).sort((a, b) => a.time - b.time)
    },
  }
}
