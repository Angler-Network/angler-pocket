import { z } from 'zod'

import { marketStateSchema } from './after-hours'

/** How the estimates of a stock (or of all stocks) did against the open: only opens that have been graded. */
export const gapTrackRecordSchema = z.object({
  /** Opens with a graded estimate. */
  n: z.number().int().nonnegative(),
  /** The share of those opens where the estimate had the direction of the gap right; null with no open. */
  hitRate: z.number().min(0).max(1).nullable(),
  /** The mean absolute error of the estimate, in percentage points; null with no open. */
  meanAbsErrorPct: z.number().nonnegative().nullable(),
  /** The share of those opens where the open was inside the range of the estimate; null with no open. */
  inRangeRate: z.number().min(0).max(1).nullable(),
})
export type GapTrackRecord = z.infer<typeof gapTrackRecordSchema>

export const nextOpenStatusSchema = z.enum([
  'estimate',
  /** The exchange is open: the estimate is for a gap that is already known. */
  'market-open',
  /** The model has too few samples at this many hours before the open. */
  'not-enough-data',
  /** The pool is too small for the model, which is fitted on deep pools. */
  'shallow-pool',
  /** No fitted model is deployed. */
  'no-model',
])
export type NextOpenStatus = z.infer<typeof nextOpenStatusSchema>

export const nextOpenSchema = z.object({
  ticker: z.string(),
  asOf: z.iso.datetime(),
  market: marketStateSchema,
  status: nextOpenStatusSchema,
  /** Where the stock is likely to open on Solana against the last close, in percent, and the range of the model errors. */
  estimate: z
    .object({
      gapPct: z.number(),
      lowPct: z.number(),
      highPct: z.number(),
      /** The test samples that the range is measured on. */
      n: z.number().int().positive(),
      /** The past opens (of those samples) that the range is measured on. Show this, not `n`: samples of one open share one gap. */
      opens: z.number().int().positive(),
      /** The hours to the open that the model fitted for, for example "2 to 8 h". */
      bucket: z.string(),
    })
    .nullable(),
  /** What the estimate was made from. Null when the exchange is open or there is no model. */
  inputs: z
    .object({
      priceAtLastCloseUsd: z.number().positive(),
      priceNowUsd: z.number().positive(),
      movePct: z.number(),
      hoursToOpen: z.number(),
      modelVersion: z.string(),
    })
    .nullable(),
  /**
   * The price on Solana at the latest opening bell (the open of the 15 minute candle), which an estimate is graded against.
   * Null when that bell was more than `GAP_GRADE_WINDOW_HOURS` (24 by default) ago: the grade is made within that time.
   */
  lastOpen: z.object({ at: z.iso.datetime(), priceUsd: z.number().positive().nullable() }),
  trackRecord: z.object({ ticker: gapTrackRecordSchema, all: gapTrackRecordSchema }),
})
export type NextOpen = z.infer<typeof nextOpenSchema>
