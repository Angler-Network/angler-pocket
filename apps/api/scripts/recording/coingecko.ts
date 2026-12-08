import { z } from 'zod'

import { createCoingeckoGet } from '../../src/coingecko/client'
import type { Config } from '../../src/config'
import { ohlcRowsSchema, type Candle } from '../../src/demo/schema'
import { UpstreamError } from '../../src/upstream'
import { RECORDER } from './config'

const HTTP_TOO_MANY_REQUESTS = 429

export const marketCoinSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  market_cap: z.number().nullable(),
})
export type MarketCoin = z.infer<typeof marketCoinSchema>

export type Platforms = Readonly<Record<string, string>>

export const priceRowSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  image: z.string().nullable(),
  current_price: z.number().nullable(),
  price_change_percentage_24h: z.number().nullable(),
})
export type PriceRow = z.infer<typeof priceRowSchema>

const coinListSchema = z.array(z.object({ id: z.string(), platforms: z.record(z.string(), z.string().nullable()) }))

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** The shared Coingecko request helper, paced for the keyless plan and retried on a rate limit. */
export function createCoingeckoRecorder(config: Config) {
  const get = createCoingeckoGet(config, fetch)
  let lastCall = 0

  async function paced<T>(path: string, schema: z.ZodType<T>, params: Record<string, string | number>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      await sleep(Math.max(0, lastCall + RECORDER.requestGapMs - Date.now()))
      lastCall = Date.now()
      try {
        return await get(path, schema, params)
      } catch (error) {
        const rateLimited = error instanceof UpstreamError && error.status === HTTP_TOO_MANY_REQUESTS
        if (!rateLimited || attempt === RECORDER.maxAttempts) throw error
        await sleep(RECORDER.retryWaitMs)
      }
    }
  }

  return {
    /** Every coin of a category, by market cap: pages until a short page, because a category can be longer than one. */
    async markets(category: string): Promise<MarketCoin[]> {
      const coins: MarketCoin[] = []
      for (let page = 1; page <= RECORDER.maxCategoryPages; page++) {
        const rows = await paced('/coins/markets', z.array(marketCoinSchema), {
          vs_currency: 'usd',
          category,
          order: 'market_cap_desc',
          per_page: RECORDER.marketsPageSize,
          page,
        })
        coins.push(...rows)
        if (rows.length < RECORDER.marketsPageSize) break
      }
      return coins
    },

    /** The contract of each coin per chain, home chain first. A native coin has none. */
    async platforms(): Promise<Map<string, Platforms>> {
      const coins = await paced('/coins/list', coinListSchema, { include_platform: 'true' })
      return new Map(
        coins.map((coin) => [
          coin.id,
          Object.fromEntries(Object.entries(coin.platforms).flatMap(([chain, mint]) => (mint ? [[chain, mint]] : []))),
        ]),
      )
    },

    /** Current price and 24 hour change of coins by id, as the keyless markets endpoint gives them. */
    async prices(ids: readonly string[]): Promise<PriceRow[]> {
      const rows: PriceRow[] = []
      for (let start = 0; start < ids.length; start += RECORDER.marketsPageSize) {
        rows.push(
          ...(await paced('/coins/markets', z.array(priceRowSchema), {
            vs_currency: 'usd',
            ids: ids.slice(start, start + RECORDER.marketsPageSize).join(','),
            per_page: RECORDER.marketsPageSize,
          })),
        )
      }
      return rows
    },

    /** Coin OHLC: the candle size follows `days`. */
    ohlc: (id: string, days: number): Promise<Candle[]> =>
      paced(`/coins/${id}/ohlc`, ohlcRowsSchema, { vs_currency: 'usd', days }),
  }
}
