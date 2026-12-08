import { z } from 'zod'

export const solanaAddressSchema = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, 'not a base58 Solana address')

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

export const ohlcvCandleSchema = z.object({
  time: z.number().int(),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number().nonnegative(),
})
export type OhlcvCandle = z.infer<typeof ohlcvCandleSchema>

export const priceReactionSchema = z.object({
  priceAtPublishUsd: z.number().positive(),
  priceNowUsd: z.number().positive(),
  changePct: z.number(),
})
export type PriceReaction = z.infer<typeof priceReactionSchema>

export const newsItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string().nullable(),
  url: z.url().nullable(),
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

export const healthSchema = z.object({
  status: z.literal('ok'),
  demo: z.boolean(),
})
export type Health = z.infer<typeof healthSchema>
