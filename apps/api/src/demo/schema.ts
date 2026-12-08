import { fileURLToPath } from 'node:url'

import { z } from 'zod'

import { anglerNewsItemSchema } from '../news/angler-schema'

export const fixturesDir = fileURLToPath(new URL('../../fixtures/', import.meta.url))

export const demoTokenSchema = z.object({
  symbol: z.string(),
  name: z.string(),
  mint: z.string(),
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
export const ohlcRowsSchema = z.array(candleSchema)

/** The candles of one token, by the `days` parameter that Coingecko took for them. */
export const ohlcvFileSchema = z.record(z.string(), ohlcRowsSchema)

export const walletFileSchema = z.object({
  wallet: z.string(),
  balances: z.array(z.object({ mint: z.string(), amount: z.number() })),
})
export type DemoWallet = z.infer<typeof walletFileSchema>

export const snapshotsFileSchema = z.object({
  snapshots: z.array(
    z.object({
      mint: z.string(),
      symbol: z.string().nullable(),
      name: z.string().nullable(),
      logoUrl: z.string().nullable(),
      priceUsd: z.number().nullable(),
      change24hPct: z.number().nullable(),
    }),
  ),
})
