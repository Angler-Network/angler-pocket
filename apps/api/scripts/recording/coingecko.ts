import { z } from 'zod'

import type { Config } from '../../src/config'
import { ohlcFileSchema, type Candle } from '../../src/news/demo/schema'

const REQUEST_GAP_MS = 4_000
const RETRY_WAIT_MS = 30_000
const MAX_ATTEMPTS = 6
const MS_PER_SECOND = 1_000
const SOLANA_PLATFORM = 'solana'
const MARKETS_PAGE_SIZE = 250
const MAX_CATEGORY_PAGES = 12

export const marketCoinSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  market_cap: z.number().nullable(),
})
export type MarketCoin = z.infer<typeof marketCoinSchema>

const coinListSchema = z.array(
  z.object({ id: z.string(), platforms: z.record(z.string(), z.string().nullable()).optional() }),
)

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function createCoingeckoRecorder({ baseUrl, apiKey, keyHeader }: Config['coingecko']) {
  let lastCall = 0

  async function get<T>(path: string, params: Record<string, string>, schema: z.ZodType<T>): Promise<T> {
    const url = new URL(`${baseUrl.replace(/\/$/, '')}${path}`)
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value)
    const headers: Record<string, string> = apiKey ? { [keyHeader]: apiKey } : {}

    for (let attempt = 1; ; attempt++) {
      await sleep(Math.max(0, lastCall + REQUEST_GAP_MS - Date.now()))
      lastCall = Date.now()
      const response = await fetch(url, { headers })
      if (response.ok) return schema.parse(await response.json())
      if (response.status !== 429 || attempt === MAX_ATTEMPTS) {
        throw new Error(`coingecko ${path} responded with status ${response.status}`)
      }
      const retryAfter = Number(response.headers.get('retry-after'))
      await sleep(retryAfter > 0 ? retryAfter * MS_PER_SECOND : RETRY_WAIT_MS)
    }
  }

  return {
    /** Every coin of a category, by market cap: pages until a short page, because a category can be longer than one page. */
    async markets(category: string): Promise<MarketCoin[]> {
      const coins: MarketCoin[] = []
      for (let page = 1; page <= MAX_CATEGORY_PAGES; page++) {
        const rows = await get(
          '/coins/markets',
          {
            vs_currency: 'usd',
            category,
            order: 'market_cap_desc',
            per_page: String(MARKETS_PAGE_SIZE),
            page: String(page),
          },
          z.array(marketCoinSchema),
        )
        coins.push(...rows)
        if (rows.length < MARKETS_PAGE_SIZE) break
      }
      return coins
    },

    async solanaMints(): Promise<Map<string, string | null>> {
      const coins = await get('/coins/list', { include_platform: 'true' }, coinListSchema)
      return new Map(coins.map((coin) => [coin.id, coin.platforms?.[SOLANA_PLATFORM] || null]))
    },

    async ohlc(id: string, days: number): Promise<Candle[]> {
      const rows = await get(
        `/coins/${id}/ohlc`,
        { vs_currency: 'usd', days: String(days) },
        ohlcFileSchema.shape.candles,
      )
      return rows
    },
  }
}
