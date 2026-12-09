import { fileURLToPath } from 'node:url'

import { multiplierSourceSchema, ohlcvTimeframeSchema } from '@angler-pocket/shared'
import { z } from 'zod'

import { ohlcvRowSchema, type OhlcvRow } from '../coingecko/schemas'
import { anglerNewsItemSchema } from '../news/angler-schema'

export const fixturesDir = fileURLToPath(new URL('../../fixtures/', import.meta.url))

const demoTokenSchema = z.object({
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

/** One recorded series: the candles and the time at which they were fetched, which is when their last candle ends. */
const ohlcvSeriesSchema = z.object({ fetchedAt: z.iso.datetime(), candles: z.array(ohlcvRowSchema) })
export type OhlcvSeries = { fetchedAt: number; candles: OhlcvRow[] }

/** The series of one token, by timeframe. */
export const ohlcvFileSchema = z.partialRecord(ohlcvTimeframeSchema, ohlcvSeriesSchema)

export const walletFileSchema = z.object({
  wallet: z.string(),
  balances: z.array(z.object({ mint: z.string(), amount: z.number() })),
})
export type DemoWallet = z.infer<typeof walletFileSchema>

const recordedSnapshotRowSchema = z.object({
  mint: z.string(),
  symbol: z.string().nullable(),
  name: z.string().nullable(),
  logoUrl: z.string().nullable(),
  priceUsd: z.number().nullable(),
  rawPriceUsd: z.number().nullable(),
  multiplier: z.number().positive(),
  multiplierSource: multiplierSourceSchema,
  change24hPct: z.number().nullable(),
  reserveUsd: z.number().nullable(),
  topPoolAddress: z.string().nullable(),
  // Recordings made before 9 December hold the token total only; the next recording writes this field, and the
  // fallback below goes with it.
  topPoolReserveUsd: z.number().nullable().optional(),
})
export const snapshotRowSchema = recordedSnapshotRowSchema.transform((row) => ({
  ...row,
  topPoolReserveUsd:
    row.topPoolReserveUsd === undefined ? (row.topPoolAddress === null ? null : row.reserveUsd) : row.topPoolReserveUsd,
}))
export type SnapshotRow = z.infer<typeof snapshotRowSchema>

export const snapshotsFileSchema = z.object({ snapshots: z.array(snapshotRowSchema) })
