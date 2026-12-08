import { z } from 'zod'

import { newsItemSchema, solanaAddressSchema } from './schemas'

export const marketStateSchema = z.object({
  /** ISO 10383 market identifier, as exchange_calendars names it (XNYS, XNAS). */
  exchange: z.string(),
  isOpen: z.boolean(),
  lastCloseAt: z.iso.datetime(),
  nextOpenAt: z.iso.datetime(),
})
export type MarketState = z.infer<typeof marketStateSchema>

export const tokenizedStockSchema = z.object({
  mint: solanaAddressSchema,
  symbol: z.string(),
  name: z.string(),
  /** The Coingecko issuer category the token came from, e.g. xstocks-ecosystem. */
  issuer: z.string(),
  logoUrl: z.url().nullable(),
  priceUsd: z.number().positive().nullable(),
  /** Reserve of the token's top pool on Solana. */
  liquidityUsd: z.number().nonnegative().nullable(),
})
export type TokenizedStock = z.infer<typeof tokenizedStockSchema>

export const afterHoursItemSchema = newsItemSchema
  .pick({ id: true, title: true, summary: true, url: true, source: true, publishedAt: true })
  .extend({
    ticker: z.string(),
    company: z.string(),
    /** True when the news came out while the exchange was closed. */
    closedAtPublish: z.boolean(),
    /** The market state at `asOf` of the feed. */
    market: marketStateSchema,
    /** The most liquid tokenized stock for the ticker. */
    token: tokenizedStockSchema,
    /** The last exchange close before publication: the reference of `moveSinceClosePct`. */
    closeBeforePublishAt: z.iso.datetime(),
    /** Moves of the token on Solana up to `asOf`, in percent; null when the price history does not cover the instant. */
    moveSinceClosePct: z.number().nullable(),
    moveSincePublishPct: z.number().nullable(),
  })
export type AfterHoursItem = z.infer<typeof afterHoursItemSchema>

export const afterHoursFeedSchema = z.object({
  items: z.array(afterHoursItemSchema),
  /** The instant the states and moves are computed for: now, or the recording time in demo mode. */
  asOf: z.iso.datetime(),
})
export type AfterHoursFeed = z.infer<typeof afterHoursFeedSchema>
