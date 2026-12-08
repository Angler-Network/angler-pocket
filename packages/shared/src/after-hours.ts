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

/** Where the multiplier of a token comes from; `none` for a token whose amount is not scaled. */
export const multiplierSourceSchema = z.enum(['token-2022 scaledUiAmountConfig', 'none'])
export type MultiplierSource = z.infer<typeof multiplierSourceSchema>

export const tokenizedStockSchema = z.object({
  mint: solanaAddressSchema,
  symbol: z.string(),
  name: z.string(),
  /** The Coingecko issuer category the token came from, e.g. xstocks-ecosystem. */
  issuer: z.string(),
  logoUrl: z.url().nullable(),
  /** The price of one UI token (one share-equivalent): the onchain price per raw unit divided by `multiplier`. */
  priceUsd: z.number().positive().nullable(),
  /** The onchain pool price per raw unit, before the division by `multiplier`. */
  rawPriceUsd: z.number().positive().nullable(),
  /** The UI amount multiplier in force now (Token-2022 scaled UI amount: splits, dividends); 1 when there is none. */
  multiplier: z.number().positive(),
  multiplierSource: multiplierSourceSchema,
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
    /** The market state at `asOf` of the feed. `market.lastCloseAt` is the reference of `moveSinceLastClosePct`. */
    market: marketStateSchema,
    /** The most liquid tokenized stock for the ticker. */
    token: tokenizedStockSchema,
    /** The last exchange close before publication: the reference of `moveSinceClosePct`. */
    closeBeforePublishAt: z.iso.datetime(),
    /** Moves of the token on Solana up to `asOf`, in percent; null when the price history does not cover the instant. */
    moveSinceLastClosePct: z.number().nullable(),
    moveSinceClosePct: z.number().nullable(),
    moveSincePublishPct: z.number().nullable(),
    /** The top pool of the token holds less than the floor of the backend (or its reserve is unknown): a trade moves the price a lot. */
    thinLiquidity: z.boolean(),
  })
export type AfterHoursItem = z.infer<typeof afterHoursItemSchema>

export const afterHoursFeedSchema = z.object({
  items: z.array(afterHoursItemSchema),
  /** The instant the states and moves are computed for: now, or the recording time in demo mode. */
  asOf: z.iso.datetime(),
})
export type AfterHoursFeed = z.infer<typeof afterHoursFeedSchema>
