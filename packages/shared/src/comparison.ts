import { z } from 'zod'

import { solanaAddressSchema } from './schemas'

/** One tokenized version of the stock in the comparison: how far its pool moved over the shared window. */
export const comparisonRowSchema = z.object({
  mint: solanaAddressSchema,
  symbol: z.string(),
  issuerName: z.string(),
  /** The pool whose candles the move is read from: the top pool of the mint. */
  poolAddress: solanaAddressSchema,
  /** Price per share at the close of the first candle of the window, after the Token-2022 multiplier. */
  startPriceUsd: z.number().positive(),
  /** Price per share at the close of the last candle of the window. */
  endPriceUsd: z.number().positive(),
  /** Our calculation: `endPriceUsd` against `startPriceUsd`, in percent. */
  movePct: z.number(),
})
export type ComparisonRow = z.infer<typeof comparisonRowSchema>

/** Why a comparison is not shown. The apps show nothing for any of them. */
export const comparisonClosedReasonSchema = z.enum([
  /** Fewer than two versions of the stock have a reliable price. */
  'fewer_than_two_versions',
  /** A candle that the window needs is missing from one of the two series, or the headline is older than the series. */
  'candle_missing',
  /** The headline came after the last completed candle: no close has followed it yet. */
  'no_close_after_headline',
])
export type ComparisonClosedReason = z.infer<typeof comparisonClosedReasonSchema>

/**
 * The two deepest reliable versions of a stock over one window: from the first candle close at or after the headline
 * to the latest completed candle close that both series have. The same two instants for both, so the rows are
 * comparable. `gapPp` is the difference of the two moves in percentage points, not a percent of a percent, and not a
 * proof of an arbitrage.
 */
export const versionComparisonSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('open'),
    ticker: z.string(),
    /** The time of the headline, as the app sent it. */
    since: z.iso.datetime(),
    /** The close of the first candle: the start of the window. */
    startAt: z.iso.datetime(),
    /** The close of the last candle: the end of the window, and the time of the data. */
    endAt: z.iso.datetime(),
    /** The deeper pool first. */
    rows: z.tuple([comparisonRowSchema, comparisonRowSchema]),
    /** Move of the first row minus move of the second row, in percentage points. */
    gapPp: z.number(),
  }),
  z.object({
    status: z.literal('closed'),
    ticker: z.string(),
    reason: comparisonClosedReasonSchema,
  }),
])
export type VersionComparison = z.infer<typeof versionComparisonSchema>
