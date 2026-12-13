import { bucketIndex, bucketLabel } from './buckets'
import type { GapModel } from './model'

const PERCENT = 100
const MS_PER_HOUR = 3_600_000

export type GapEstimate = {
  /** Where the stock is likely to open against the close, in percent, on Solana. */
  gapPct: number
  /** The range that 80% (by default) of the errors of the model were in, around the gap, in percent. */
  lowPct: number
  highPct: number
  /** The move since the close that the estimate is made from, in percent. */
  movePct: number
  hoursToOpen: number
  /** The samples the range is measured on. */
  n: number
  /** The past opens that the samples are from: how many opens the range is measured on. */
  opens: number
  bucket: string
  modelVersion: string
}

export type EstimateInput = {
  /** The price now, and at the last close, in USD per share. */
  priceNowUsd: number
  priceAtLastCloseUsd: number
  /** The time from now to the next open, in ms. */
  msToOpen: number
  /** The stock: its range is scaled to how much the line misses on it. */
  ticker: string
}

/** `not-enough-data` is a bucket with too few test samples (or no fit); `open` is a time at or after the open. */
export type EstimateResult = { ok: true; estimate: GapEstimate } | { ok: false; reason: 'not-enough-data' | 'open' }

/**
 * The estimate of the next open gap from the move since the close and the hours to the open, on a fitted model:
 * `gap = intercept + slope x` of the bucket that the hours fall in, with the range of the errors of that bucket times the
 * scale of the stock.
 */
export function estimateGap(input: EstimateInput, model: GapModel): EstimateResult {
  const hoursToOpen = input.msToOpen / MS_PER_HOUR
  const index = bucketIndex(hoursToOpen, model.settings.bucketEdgesHours)
  if (index === null) return { ok: false, reason: 'open' }
  const bucket = model.buckets[index]
  if (
    bucket === undefined ||
    !bucket.hasEstimate ||
    bucket.line === null ||
    bucket.residualLowPct === null ||
    bucket.residualHighPct === null ||
    !(input.priceAtLastCloseUsd > 0) ||
    !(input.priceNowUsd > 0)
  ) {
    return { ok: false, reason: 'not-enough-data' }
  }
  const movePct = (input.priceNowUsd / input.priceAtLastCloseUsd - 1) * PERCENT
  const gapPct = bucket.line.intercept + bucket.line.slope * movePct
  const scale = model.stockScales[input.ticker] ?? 1
  return {
    ok: true,
    estimate: {
      gapPct,
      lowPct: gapPct + scale * bucket.residualLowPct,
      highPct: gapPct + scale * bucket.residualHighPct,
      movePct,
      hoursToOpen,
      n: bucket.testSamples,
      opens: bucket.testSessions,
      bucket: bucketLabel(index, model.settings.bucketEdgesHours),
      modelVersion: model.version,
    },
  }
}

export type Grade = {
  /** What the gap turned out to be: the bell price against the close price, in percent. */
  actualPct: number
  /** The estimate minus the actual, in percent. */
  errorPct: number
  absErrorPct: number
  /** The estimate had the direction of the gap right. A gap of zero has no direction: it counts as no hit. */
  hit: boolean
  /** The actual gap was inside the range of the estimate. */
  inRange: boolean
}

/** The estimate against what happened: the price at the bell and the price at the close it was made against. */
export function gradeEstimate(
  estimate: Pick<GapEstimate, 'gapPct' | 'lowPct' | 'highPct'>,
  bellPriceUsd: number,
  closePriceUsd: number,
): Grade {
  const actualPct = (bellPriceUsd / closePriceUsd - 1) * PERCENT
  const errorPct = estimate.gapPct - actualPct
  return {
    actualPct,
    errorPct,
    absErrorPct: Math.abs(errorPct),
    hit: actualPct !== 0 && Math.sign(estimate.gapPct) === Math.sign(actualPct),
    inRange: actualPct >= estimate.lowPct && actualPct <= estimate.highPct,
  }
}
