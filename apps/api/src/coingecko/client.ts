import type { OhlcvCandle } from '@angler-pocket/shared'
import type { z } from 'zod'

import type { Config } from '../config'
import { fetchJson, type Fetch } from '../upstream'
import { ohlcvResponseSchema, tokenPriceResponseSchema, tokensMultiResponseSchema } from './schemas'

const SERVICE = 'coingecko'
export const NETWORK = 'solana'
// Documented per-request limit of the free plans.
export const MAX_ADDRESSES_PER_REQUEST = 30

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
  const { baseUrl, apiKey, keyHeader } = config.coingecko
  const headers = new Headers({ accept: 'application/json' })
  if (apiKey !== undefined) headers.set(keyHeader, apiKey)

  return function get<T>(path: string, schema: z.ZodType<T>, params: Record<string, string | number> = {}) {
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

    async tokenInfos(mints: readonly string[]) {
      assertBatch(mints)
      const response = await get(
        `/onchain/networks/${NETWORK}/tokens/multi/${mints.join(',')}`,
        tokensMultiResponseSchema,
      )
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
      return response.data.attributes.ohlcv_list
        .map(([time, open, high, low, close, volume]) => ({ time, open, high, low, close, volume }))
        .sort((a, b) => a.time - b.time)
    },
  }
}
