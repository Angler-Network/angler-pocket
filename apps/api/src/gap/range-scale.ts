import { bucketIndex } from './buckets'
import type { GapSample } from './samples'

type Line = { intercept: number; slope: number }

function median(values: readonly number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? (sorted[middle] ?? null) : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
}

/** What the gap was above the line of the bucket of the sample, in percent; null when the bucket has no line. */
export function residualOf(
  sample: GapSample,
  lines: readonly (Line | null)[],
  edges: readonly number[],
): number | null {
  const index = bucketIndex(sample.hoursToOpen, edges)
  const line = index === null ? null : lines[index]
  if (line === null || line === undefined) return null
  return sample.gapPct - (line.intercept + line.slope * sample.movePct)
}

/**
 * How wide the errors of each stock are against the errors of all stocks, on the fit sessions: 0.5 for a stock that the
 * line misses by half as much as the typical stock, 2 for one it misses by twice as much. Each error is first divided by
 * the median error of its bucket, because an estimate made far from the open misses by more than one made near it. A
 * stock with fewer than `minSamples` samples gets no scale (it is 1).
 */
export function stockScales(
  train: readonly GapSample[],
  lines: readonly (Line | null)[],
  edges: readonly number[],
  minSamples: number,
): Record<string, number> {
  const residuals = train.map((sample) => ({ sample, residual: residualOf(sample, lines, edges) }))
  const bucketMedian = lines.map((_, index) =>
    median(
      residuals
        .filter(({ sample, residual }) => residual !== null && bucketIndex(sample.hoursToOpen, edges) === index)
        .map(({ residual }) => Math.abs(residual ?? 0)),
    ),
  )
  const byStock = new Map<string, number[]>()
  const all: number[] = []
  for (const { sample, residual } of residuals) {
    const index = bucketIndex(sample.hoursToOpen, edges)
    const typical = index === null ? null : bucketMedian[index]
    if (residual === null || typical === null || typical === undefined || typical <= 0) continue
    const relative = Math.abs(residual) / typical
    all.push(relative)
    if (sample.ticker === undefined) continue
    byStock.set(sample.ticker, [...(byStock.get(sample.ticker) ?? []), relative])
  }
  const overall = median(all)
  if (overall === null || overall <= 0) return {}
  const scales: Record<string, number> = {}
  for (const [ticker, values] of byStock) {
    const own = median(values)
    if (values.length >= minSamples && own !== null && own > 0) scales[ticker] = own / overall
  }
  return scales
}

/** The scale of the stock of a sample: 1 when it has none. */
export function scaleOf(sample: Pick<GapSample, 'ticker'>, scales: Readonly<Record<string, number>>): number {
  return sample.ticker === undefined ? 1 : (scales[sample.ticker] ?? 1)
}

type RangeBucket = { line: Line | null; residualLowPct: number | null; residualHighPct: number | null }

/**
 * For each stock, the share of its samples whose gap fell inside the range of the estimate: about 0.8 for a range of
 * the 10th to the 90th percentile when the range fits the stock. A stock far above that got a range too wide for it.
 */
export function coverageByStock(
  samples: readonly GapSample[],
  buckets: readonly RangeBucket[],
  edges: readonly number[],
  scales: Readonly<Record<string, number>>,
): Record<string, number> {
  const counts = new Map<string, { inside: number; all: number }>()
  for (const sample of samples) {
    const index = bucketIndex(sample.hoursToOpen, edges)
    const bucket = index === null ? undefined : buckets[index]
    if (sample.ticker === undefined || bucket?.line == null) continue
    if (bucket.residualLowPct === null || bucket.residualHighPct === null) continue
    const residual = sample.gapPct - (bucket.line.intercept + bucket.line.slope * sample.movePct)
    const scale = scaleOf(sample, scales)
    const inside = residual >= scale * bucket.residualLowPct && residual <= scale * bucket.residualHighPct
    const count = counts.get(sample.ticker) ?? { inside: 0, all: 0 }
    counts.set(sample.ticker, { inside: count.inside + (inside ? 1 : 0), all: count.all + 1 })
  }
  return Object.fromEntries([...counts].map(([ticker, { inside, all }]) => [ticker, inside / all]))
}
