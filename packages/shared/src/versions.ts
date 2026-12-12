import { z } from 'zod'

import { tokenizedStockSchema, unreliableReasonSchema } from './after-hours'

/** One tokenized version of a stock: a token of the ticker that Coingecko lists, with the numbers that compare it with the others. */
export const stockVersionSchema = z.object({
  /** The token with its issuer, its price per share and the liquidity of its top pool. */
  token: tokenizedStockSchema,
  /** The issuer as people name it: xStocks, Ondo, Backpack. */
  issuerName: z.string(),
  /** The chain the token lives on. Only Solana tokens are listed: they are the ones the app can quote. */
  chain: z.literal('solana'),
  /** Our calculation: the pool price per share against `referencePriceUsd`, in percent; positive when the pool is above. Null without both prices. */
  gapPct: z.number().nullable(),
  /** The trading volume of the token over 24 hours, in USD, on Solana; null when Coingecko has none. */
  volume24hUsd: z.number().nonnegative().nullable(),
  /**
   * Why the pool price of this version is not reliable (the stock guard: a pool under the liquidity floor, or a price too far
   * from the all-venue price); null when it is. An unreliable version is listed, but its price and gap are not shown.
   */
  unreliable: unreliableReasonSchema.nullable(),
})
export type StockVersion = z.infer<typeof stockVersionSchema>

/** Every Solana version of a ticker, the deepest pool first. */
export const stockVersionsSchema = z.object({
  ticker: z.string(),
  /** Coingecko's price of the stock over all tokenized venues, the one every gap is measured against; null when it has none. */
  referencePriceUsd: z.number().positive().nullable(),
  versions: z.array(stockVersionSchema),
})
export type StockVersions = z.infer<typeof stockVersionsSchema>
