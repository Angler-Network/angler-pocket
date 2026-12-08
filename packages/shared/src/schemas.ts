import { isAddress } from '@solana/kit'
import { z } from 'zod'

export const solanaAddressSchema = z.string().refine((value): boolean => isAddress(value), 'not a Solana address')

export const holdingSchema = z.object({
  mint: solanaAddressSchema,
  symbol: z.string(),
  name: z.string(),
  logoUrl: z.url().nullable(),
  amount: z.number().nonnegative(),
  priceUsd: z.number().nonnegative().nullable(),
  valueUsd: z.number().nonnegative().nullable(),
  change24hPct: z.number().nullable(),
})
export type Holding = z.infer<typeof holdingSchema>

export const portfolioSchema = z.object({
  wallet: solanaAddressSchema,
  totalValueUsd: z.number().nonnegative(),
  change24hUsd: z.number(),
  change24hPct: z.number().nullable(),
  holdings: z.array(holdingSchema),
  updatedAt: z.iso.datetime(),
})
export type Portfolio = z.infer<typeof portfolioSchema>

export const ohlcvTimeframeSchema = z.enum(['1h', '24h', '7d', '30d', '90d'])
export type OhlcvTimeframe = z.infer<typeof ohlcvTimeframeSchema>

export const ohlcvCandleSchema = z.object({
  // Unix seconds, start of the candle.
  time: z.number().int(),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number().nonnegative(),
})
export type OhlcvCandle = z.infer<typeof ohlcvCandleSchema>

export const priceReactionSchema = z.object({
  // The token whose price moved: an item can mention several of the requested tokens.
  mint: solanaAddressSchema,
  priceAtPublishUsd: z.number().positive(),
  priceNowUsd: z.number().positive(),
  changePct: z.number(),
})
export type PriceReaction = z.infer<typeof priceReactionSchema>

export const newsItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string().nullable(),
  url: z.httpUrl().nullable(),
  source: z.string().nullable(),
  coins: z.array(z.string()),
  importance: z.number().int().min(0).max(100),
  publishedAt: z.iso.datetime(),
  reaction: priceReactionSchema.nullable(),
})
export type NewsItem = z.infer<typeof newsItemSchema>

export const newsFeedSchema = z.object({
  items: z.array(newsItemSchema),
  nextCursor: z.string().nullable(),
})
export type NewsFeed = z.infer<typeof newsFeedSchema>

export const alertSchema = z.object({
  /** The id of the news item; a phone shows each id once. */
  id: z.string(),
  mint: solanaAddressSchema,
  symbol: z.string(),
  title: z.string(),
  url: z.httpUrl().nullable(),
  publishedAt: z.iso.datetime(),
  /** Price move from the publication of the news to now, in percent. */
  changePct: z.number(),
})
export type Alert = z.infer<typeof alertSchema>

export const alertsSchema = z.object({ items: z.array(alertSchema) })
export type Alerts = z.infer<typeof alertsSchema>

export const healthSchema = z.object({
  status: z.literal('ok'),
  demo: z.boolean(),
  /** The commit of the running image; null outside an image. Optional, so an older backend still parses. */
  commit: z.string().nullable().optional(),
})
export type Health = z.infer<typeof healthSchema>

export const apiErrorSchema = z.object({ error: z.string() })
export type ApiErrorBody = z.infer<typeof apiErrorSchema>
