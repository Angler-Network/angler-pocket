import { z } from 'zod'

import { allVenuesSchema, marketStateSchema, tokenizedStockSchema } from './after-hours'

/** One tokenized stock of the board, with what a row shows and what the stock screen needs before any story is read. */
export const boardEntrySchema = z.object({
  ticker: z.string(),
  /** The company, from the name of the token on Coingecko. */
  company: z.string(),
  logoUrl: z.url().nullable(),
  /** The most liquid token of the ticker, with its price now (per share) and the liquidity of its top pool. */
  token: tokenizedStockSchema,
  /** The token price on Solana at `market.lastCloseAt`, not the exchange close price. */
  priceAtLastCloseUsd: z.number().positive(),
  /** The move of the token on Solana since `market.lastCloseAt`, in percent. */
  moveSinceLastClosePct: z.number(),
  /** The prices from the last close to now, oldest first, for a sparkline: the first is `priceAtLastCloseUsd`. */
  series: z.array(z.number().positive()),
  /** The stories of the After Hours feed that came out since the last close. */
  storiesSinceClose: z.number().int().nonnegative(),
  allVenues: allVenuesSchema.nullable(),
  /**
   * The top pool holds at least `BOARD_DEEP_POOL_USD` and the pool price has no gap note: a move a person can trust and
   * trade. The board lists these first; the others follow as "Smaller pools".
   */
  deepPool: z.boolean().default(true),
})
export type BoardEntry = z.infer<typeof boardEntrySchema>

/** Every tokenized stock above the liquidity floor with a reliable price: the deep pools first, each group by the largest move since the close. */
export const boardSchema = z.object({
  items: z.array(boardEntrySchema),
  market: marketStateSchema,
  /** The instant that the prices and moves are for: now, or the recording time in demo mode. */
  asOf: z.iso.datetime(),
  /** The pool depth in USD from which a pool counts as deep; null from a backend that does not send it. */
  deepPoolUsd: z.number().nonnegative().nullable().default(null),
})
export type Board = z.infer<typeof boardSchema>

export const stockHitSchema = z.object({
  ticker: z.string(),
  company: z.string(),
  logoUrl: z.url().nullable(),
  /** False for a stock with no reliable price now: it can be found and followed, but has no row on the board. */
  onBoard: z.boolean(),
})
export type StockHit = z.infer<typeof stockHitSchema>

export const stockSearchSchema = z.object({ results: z.array(stockHitSchema) })
export type StockSearch = z.infer<typeof stockSearchSchema>
