import { fileURLToPath } from 'node:url'

import { z } from 'zod'

import { anglerNewsItemSchema } from '../angler-schema'

export const fixturesDir = fileURLToPath(new URL('../../../fixtures/', import.meta.url))

export const demoTokenSchema = z.object({
  symbol: z.string(),
  name: z.string(),
  mint: z.string().nullable(),
  stablecoin: z.boolean(),
})
export type DemoToken = z.infer<typeof demoTokenSchema>

export const manifestSchema = z.object({
  recordedAt: z.iso.datetime(),
  tokens: z.array(demoTokenSchema),
})

export const newsFileSchema = z.object({ items: z.array(anglerNewsItemSchema) })

const candleSchema = z.tuple([z.number(), z.number(), z.number(), z.number(), z.number()])
export type Candle = z.infer<typeof candleSchema>

/** Coingecko `/coins/{id}/ohlc`: rows of [time in ms, open, high, low, close]. */
export const ohlcFileSchema = z.object({ candles: z.array(candleSchema) })
