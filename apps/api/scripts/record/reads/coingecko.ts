import { z } from 'zod'

import { createCoingeckoGet } from '../../../src/coingecko/client'
import type { Config } from '../../../src/core/config'
import type { Fetch } from '../../../src/core/upstream'
import { RECORDER } from '../config'
import { sleep } from '../retry'

const marketCoinSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  market_cap: z.number().nullable(),
})
export type MarketCoin = z.infer<typeof marketCoinSchema>

export type Platforms = Readonly<Record<string, string>>

const topHoldersSchema = z.object({
  data: z.object({ attributes: z.object({ holders: z.array(z.object({ address: z.string() })) }) }),
})

const coinListSchema = z.array(z.object({ id: z.string(), platforms: z.record(z.string(), z.string().nullable()) }))

/** The shared Coingecko request helper, paced for the keyless plan. The fetch passed in retries a failed request. */
export function createCoingeckoRecorder(config: Config, fetchImpl: Fetch) {
  const get = createCoingeckoGet(config, fetchImpl)
  let lastCall = 0

  async function paced<T>(path: string, schema: z.ZodType<T>, params: Record<string, string | number>): Promise<T> {
    await sleep(Math.max(0, lastCall + RECORDER.requestGapMs - Date.now()))
    lastCall = Date.now()
    return get(path, schema, params)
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

    /** The wallets of the largest holders of a token (an Analyst plan endpoint that refuses a count above its plan limit). */
    async topHolders(mint: string): Promise<string[]> {
      const response = await paced(`/onchain/networks/solana/tokens/${mint}/top_holders`, topHoldersSchema, {
        holders: RECORDER.sampleWallet.holdersPerToken,
      })
      return response.data.attributes.holders.map((holder) => holder.address)
    },
  }
}
