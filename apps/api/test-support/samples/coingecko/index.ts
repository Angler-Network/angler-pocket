import { z } from 'zod'

import { rwaListSchema, rwaMarketRowSchema, rwaTickersSchema, tokenPoolsSchema } from '../../../src/coingecko/schemas'
import raw from './rwa.json'
import wsolPoolsRaw from './wsol-pools.json'

const rwaSamplesSchema = z.object({
  recordedAt: z.iso.datetime(),
  list: rwaListSchema,
  markets: z.array(rwaMarketRowSchema),
  tickers: rwaTickersSchema,
})

/** Answers of the Coingecko RWA endpoints as they were sent on 12 December 2026: the schemas must read them. */
export const rwaSamples = rwaSamplesSchema.parse(raw)

const wsolPoolsSampleSchema = z.object({
  recordedAt: z.iso.datetime(),
  coinPriceUsd: z.number().positive(),
  pools: tokenPoolsSchema,
})

/**
 * The pools of wrapped SOL on 13 December 2026: the first page by volume, and two pools against a worthless token that
 * report reserves of over a billion dollars at a SOL price of 260 to 283 USD. `coinPriceUsd` is the SOL price then.
 */
export const wsolPoolsSample = wsolPoolsSampleSchema.parse(wsolPoolsRaw)
