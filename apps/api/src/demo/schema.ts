import { fileURLToPath } from 'node:url'

import { ohlcvTimeframeSchema } from '@angler-pocket/shared'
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

/** Coin OHLC is not used: the recording has the pool OHLCV of the live path, as [time in s, o, h, l, c, volume]. */
export const candleRowSchema = z.tuple([z.number(), z.number(), z.number(), z.number(), z.number(), z.number()])
export type CandleRow = z.infer<typeof candleRowSchema>

/** One recorded series: the candles and the time at which they were fetched, which is when their last candle ends. */
export const ohlcvSeriesSchema = z.object({ fetchedAt: z.iso.datetime(), candles: z.array(candleRowSchema) })
export type OhlcvSeries = { fetchedAt: number; candles: CandleRow[] }

/** The series of one token, by timeframe. */
export const ohlcvFileSchema = z.partialRecord(ohlcvTimeframeSchema, ohlcvSeriesSchema)

export const walletFileSchema = z.object({
  wallet: z.string(),
  balances: z.array(z.object({ mint: z.string(), amount: z.number() })),
})
export type DemoWallet = z.infer<typeof walletFileSchema>

export const snapshotRowSchema = z.object({
  mint: z.string(),
  symbol: z.string().nullable(),
  name: z.string().nullable(),
  logoUrl: z.string().nullable(),
  priceUsd: z.number().nullable(),
  change24hPct: z.number().nullable(),
  reserveUsd: z.number().nullable(),
  topPoolAddress: z.string().nullable(),
})

export const snapshotsFileSchema = z.object({ snapshots: z.array(snapshotRowSchema) })
