import { z } from 'zod'

import { newsItemSchema, solanaAddressSchema } from './schemas'

export const marketStateSchema = z.object({
  /** ISO 10383 market identifier, as exchange_calendars names it (XNYS, XNAS). */
  exchange: z.string(),
  isOpen: z.boolean(),
  lastCloseAt: z.iso.datetime(),
  /** The opening bell of the latest session: today's while the exchange is open, else the one that just ended. */
  lastOpenAt: z.iso.datetime(),
  nextOpenAt: z.iso.datetime(),
  /** The close of today's session while the exchange is open, else of the next session. */
  nextCloseAt: z.iso.datetime(),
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

/**
 * The price of the same stock across all tokenized venues (Coingecko RWA data), next to the price of the largest pool on
 * Solana. It is not the share price: a token can differ from the share, most of all while the exchange is closed.
 */
export const allVenuesSchema = z.object({
  priceUsd: z.number().positive(),
  /** Our calculation, not a Coingecko field: the pool price per share against `priceUsd`, in percent; positive when the pool is above. */
  poolGapPct: z.number(),
  /** The gap is above the note level: show `priceUsd` next to the pool price, and do not headline the move without it. */
  gapNoted: z.boolean(),
})
export type AllVenues = z.infer<typeof allVenuesSchema>

export const afterHoursItemSchema = newsItemSchema
  .pick({ id: true, title: true, summary: true, url: true, source: true, publishedAt: true })
  .extend({
    ticker: z.string(),
    company: z.string(),
    /**
     * How important Angler rates the news, 0 to 100; null when the read did not carry it (a recording made before this
     * field). Absent from a backend older than this field.
     */
    importance: z.number().int().min(0).max(100).nullable().optional(),
    /** True when the news came out while the exchange was closed. */
    closedAtPublish: z.boolean(),
    /** The market state at `asOf` of the feed. `market.lastCloseAt` is the reference of `moveSinceLastClosePct`. */
    market: marketStateSchema,
    /** The most liquid tokenized stock for the ticker. */
    token: tokenizedStockSchema,
    /** The last exchange close before publication: the reference of `moveSinceClosePct`. */
    closeBeforePublishAt: z.iso.datetime(),
    /**
     * The price of one token (after the multiplier of that moment) at `market.lastCloseAt`, in USD: the hourly candle that
     * `moveSinceLastClosePct` starts from. It is the token price on Solana at the close, not the exchange close price.
     */
    priceAtLastCloseUsd: z.number().positive(),
    /** Moves of the token on Solana up to `asOf`, in percent; null when the price history does not cover the instant. */
    moveSinceLastClosePct: z.number().nullable(),
    moveSinceClosePct: z.number().nullable(),
    moveSincePublishPct: z.number().nullable(),
    /**
     * Open exchange only: the token's move on Solana from the last close to today's opening bell, in percent. The price
     * at the bell is the open of the 15 minute candle that starts there. Null while the exchange is closed, or when that
     * candle could not be read: the move is left out, not measured from the hour before.
     */
    moveToOpenPct: z.number().nullable(),
    /**
     * The token's move during the latest session: from its opening bell to now while the exchange is open, to its close
     * once it has closed. Read from the same bell candle, only while the exchange is open and for an hour after its close
     * (`AFTER_HOURS_SESSION_MOVE_MINUTES`); null otherwise, and in demo mode, whose recording has hourly candles only.
     */
    moveSessionPct: z.number().nullable(),
    /**
     * The all-venue price of the stock; null when Coingecko has none (the depth of the pool decided alone) and in demo mode.
     * Absent from a backend older than this field.
     */
    allVenues: allVenuesSchema.nullable().optional(),
    /**
     * Always false: a stock under the liquidity floor is not in the feed. Kept so that the apps built before that rule
     * (release v0.1.0) still read the feed; remove it with the next app release.
     */
    thinLiquidity: z.literal(false),
  })
export type AfterHoursItem = z.infer<typeof afterHoursItemSchema>

/**
 * Why the backend does not trust the price of a tokenized stock on Solana: its top pool holds less than the floor (or its
 * reserve is unknown), or the pool price is too far from the Coingecko all-venue price of the same stock.
 */
export const unreliableReasonSchema = z.enum(['thin_pool', 'price_gap'])
export type UnreliableReason = z.infer<typeof unreliableReasonSchema>

/** A story whose stock is left out of the feed for its price: a link to the story can say so instead of showing a price. */
export const unreliableStorySchema = z.object({
  id: afterHoursItemSchema.shape.id,
  ticker: z.string(),
  company: z.string(),
  reason: unreliableReasonSchema,
})
export type UnreliableStory = z.infer<typeof unreliableStorySchema>

export const afterHoursFeedSchema = z.object({
  items: z.array(afterHoursItemSchema),
  /** The stories whose stock has no reliable price now. They are not in `items`. */
  unreliable: z.array(unreliableStorySchema),
  /** The instant the states and moves are computed for: now, or the recording time in demo mode. */
  asOf: z.iso.datetime(),
})
export type AfterHoursFeed = z.infer<typeof afterHoursFeedSchema>

export const venueSchema = z.object({ name: z.string(), volumeUsd: z.number().nonnegative() })

/** Where a stock trades on tokenized venues now, from the Coingecko RWA tickers: stale and anomalous quotes are left out. */
export const stockVenuesSchema = z.object({
  venueCount: z.number().int().nonnegative(),
  /** The 24h volume of all venues together, in USD. */
  volume24hUsd: z.number().nonnegative(),
  /** The venues with the most 24h volume, the largest first. */
  top: z.array(venueSchema),
})
export type StockVenues = z.infer<typeof stockVenuesSchema>

/** `venues` is null when the read is not possible (the plan of the key, or Coingecko is down) or the stock is not listed. */
export const stockVenuesResponseSchema = z.object({ ticker: z.string(), venues: stockVenuesSchema.nullable() })
export type StockVenuesResponse = z.infer<typeof stockVenuesResponseSchema>
