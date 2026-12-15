import { bucketIndex } from '../../src/gap/buckets'
import type { GapBucket, GapModel } from '../../src/gap/model'
import { scaleOf, stockScales } from './range-scale'
import type { GapSample } from './samples'

const PERCENT = 100

export type FitSettings = GapModel['settings']

/** Ordinary least squares of `gapPct` on `movePct`. A flat x (no spread) gives the mean and a slope of 0. */
export function fitLine(
  points: readonly Pick<GapSample, 'movePct' | 'gapPct'>[],
): { intercept: number; slope: number } | null {
  if (points.length < 2) return null
  const n = points.length
  const meanX = points.reduce((sum, point) => sum + point.movePct, 0) / n
  const meanY = points.reduce((sum, point) => sum + point.gapPct, 0) / n
  const spread = points.reduce((sum, point) => sum + (point.movePct - meanX) ** 2, 0)
  const slope = spread === 0 ? 0 : points.reduce((sum, p) => sum + (p.movePct - meanX) * (p.gapPct - meanY), 0) / spread
  return { intercept: meanY - slope * meanX, slope }
}

/** The p-th percentile (0 to 100) of the values, by linear interpolation between the nearest ranks. */
export function percentile(values: readonly number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b)
  const rank = (p / PERCENT) * (sorted.length - 1)
  const lower = Math.floor(rank)
  const upper = Math.ceil(rank)
  const at = (index: number) => sorted[index] ?? Number.NaN
  return at(lower) + (at(upper) - at(lower)) * (rank - lower)
}

const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

/** The share of the calls with the sign of the gap right, among gaps that are not zero; null when there is none. */
function hitRate(pairs: readonly { predicted: number; actual: number }[]): number | null {
  const called = pairs.filter(({ actual }) => actual !== 0)
  if (called.length === 0) return null
  return called.filter(({ predicted, actual }) => Math.sign(predicted) === Math.sign(actual)).length / called.length
}

type Split = { train: GapSample[]; test: GapSample[]; trainSessions: number; testSessions: number }

/** The newest `testShare` of the sessions are the test; everything older is the fit. The split is by time, never at random. */
export function splitBySession(samples: readonly GapSample[], testShare: number): Split {
  const sessions = [...new Set(samples.map((sample) => sample.openAtMs))].sort((a, b) => a - b)
  const testCount = Math.max(1, Math.round(sessions.length * testShare))
  const firstTest = sessions[sessions.length - testCount] ?? Number.POSITIVE_INFINITY
  return {
    train: samples.filter((sample) => sample.openAtMs < firstTest),
    test: samples.filter((sample) => sample.openAtMs >= firstTest),
    trainSessions: sessions.length - testCount,
    testSessions: testCount,
  }
}

const sessionsOf = (samples: readonly GapSample[]) => new Set(samples.map((sample) => sample.openAtMs)).size

type Line = { intercept: number; slope: number }

function fitBucket(
  index: number,
  split: Split,
  settings: FitSettings,
  line: Line | null,
  scales: Readonly<Record<string, number>>,
): GapBucket {
  const { bucketEdgesHours: edges } = settings
  const inBucket = (sample: GapSample) => bucketIndex(sample.hoursToOpen, edges) === index
  const train = split.train.filter(inBucket)
  const test = split.test.filter(inBucket)
  const base = {
    fromHours: edges[index - 1] ?? 0,
    toHours: edges[index] ?? null,
    trainSamples: train.length,
    trainSessions: sessionsOf(train),
    testSamples: test.length,
    testSessions: sessionsOf(test),
    line,
  }
  if (line === null || test.length === 0) {
    return { ...base, residualLowPct: null, residualHighPct: null, hasEstimate: false, scores: null }
  }

  const predicted = test.map((sample) => line.intercept + line.slope * sample.movePct)
  const residuals = test.map((sample, i) => sample.gapPct - (predicted[i] ?? 0))
  // The range is of the errors divided by the scale of their stock: a stock of scale 2 gets a range twice as wide.
  const scaled = test.map((sample, i) => (residuals[i] ?? 0) / scaleOf(sample, scales))
  const low = percentile(scaled, settings.rangeLowPct)
  const high = percentile(scaled, PERCENT - settings.rangeLowPct)
  return {
    ...base,
    residualLowPct: low,
    residualHighPct: high,
    hasEstimate: test.length >= settings.minSamples,
    scores: {
      model: {
        mae: mean(residuals.map(Math.abs)),
        hitRate: hitRate(test.map((sample, i) => ({ predicted: predicted[i] ?? 0, actual: sample.gapPct }))),
      },
      noGap: { mae: mean(test.map((sample) => Math.abs(sample.gapPct))), hitRate: null },
      moveSoFar: {
        mae: mean(test.map((sample) => Math.abs(sample.gapPct - sample.movePct))),
        hitRate: hitRate(test.map((sample) => ({ predicted: sample.movePct, actual: sample.gapPct }))),
      },
    },
  }
}

/**
 * One line for each bucket of hours to the open, fitted on the older sessions and scored on the newer. The range is the
 * spread of the errors on the newer sessions, so it says what an estimate was off by on data the line has not seen. The
 * scale of each stock (how much more or less than the typical stock the line misses on it) is measured on the older
 * sessions, and the range of a bucket is for a stock of scale 1.
 */
export function fitBuckets(samples: readonly GapSample[], settings: FitSettings) {
  const split = splitBySession(samples, settings.testShare)
  const edges = settings.bucketEdgesHours
  const lines = Array.from({ length: edges.length + 1 }, (_, index) =>
    fitLine(split.train.filter((sample) => bucketIndex(sample.hoursToOpen, edges) === index)),
  )
  const scales = stockScales(split.train, lines, edges, settings.minSamples)
  const buckets = lines.map((line, index) => fitBucket(index, split, settings, line, scales))
  return { buckets, stockScales: scales, trainSessions: split.trainSessions, testSessions: split.testSessions }
}
