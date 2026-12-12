import { z } from 'zod'

import { rwaListSchema, rwaMarketRowSchema, rwaTickersSchema } from '../schemas'
import raw from './rwa.json'

const rwaSamplesSchema = z.object({
  recordedAt: z.iso.datetime(),
  list: rwaListSchema,
  markets: z.array(rwaMarketRowSchema),
  tickers: rwaTickersSchema,
})

/** Answers of the Coingecko RWA endpoints as they were sent on 12 December 2026: the schemas must read them. */
export const rwaSamples = rwaSamplesSchema.parse(raw)
