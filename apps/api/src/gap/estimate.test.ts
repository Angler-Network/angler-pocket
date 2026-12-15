import { describe, expect, it } from 'vitest'

import { bucketIndex, bucketLabel } from './buckets'
import { estimateGap, gradeEstimate } from './estimate'
import type { GapBucket, GapModel } from './model'
import { MS_PER_HOUR } from '../core/time'

const bucket = (fromHours: number, toHours: number | null, over: Partial<GapBucket> = {}): GapBucket => ({
  fromHours,
  toHours,
  trainSamples: 900,
  trainSessions: 40,
  testSamples: 300,
  testSessions: 12,
  line: { intercept: 0.1, slope: 0.5 },
  residualLowPct: -1.2,
  residualHighPct: 1.6,
  hasEstimate: true,
  scores: null,
  ...over,
})
const model: GapModel = {
  version: '2026-12-13-abc1234',
  fittedAt: '2026-12-13T10:00:00.000Z',
  codeVersion: 'abc1234',
  data: {
    from: '2026-01-01T00:00:00.000Z',
    to: '2026-12-11T21:00:00.000Z',
    tokens: 10,
    sessions: 240,
    trainSessions: 180,
    testSessions: 60,
    leftOut: 0,
  },
  settings: { bucketEdgesHours: [2, 8], minSamples: 200, testShare: 0.25, rangeLowPct: 10, maxAbsMovePct: 25 },
  buckets: [bucket(0, 2), bucket(2, 8, { hasEstimate: false, testSamples: 50 }), bucket(8, null)],
  stockScales: { SPY: 0.5 },
}

describe('buckets', () => {
  it('puts a time before the open in the bucket whose end it does not pass, and none at or after the open', () => {
    const edges = [2, 8]
    expect([0.5, 2, 2.01, 8, 8.5, 65].map((hours) => bucketIndex(hours, edges))).toEqual([0, 0, 1, 1, 2, 2])
    expect([0, -1].map((hours) => bucketIndex(hours, edges))).toEqual([null, null])
    expect([0, 1, 2].map((index) => bucketLabel(index, edges))).toEqual(['up to 2 h', '2 to 8 h', '8 h and more'])
  })
})

describe('estimateGap', () => {
  it('is the line of the bucket at the move so far, with the range of its errors around it', () => {
    // 3% above the close, 10 hours before the open: 0.1 + 0.5 * 3 = 1.6, range -1.2 to +1.6 around it.
    const result = estimateGap(
      { priceNowUsd: 103, priceAtLastCloseUsd: 100, msToOpen: 10 * MS_PER_HOUR, ticker: 'TSLA' },
      model,
    )
    expect(result.ok && result.estimate.movePct).toBeCloseTo(3, 12)
    expect(result.ok && result.estimate.gapPct).toBeCloseTo(1.6, 12)
    expect(result.ok && result.estimate).toMatchObject({
      hoursToOpen: 10,
      n: 300,
      opens: 12,
      bucket: '8 h and more',
      modelVersion: model.version,
    })
    expect(result.ok && result.estimate.lowPct).toBeCloseTo(0.4, 12)
    expect(result.ok && result.estimate.highPct).toBeCloseTo(3.2, 12)
  })

  it('scales the range to the stock: a stock the line misses by half as much gets half the range', () => {
    const result = estimateGap(
      { priceNowUsd: 103, priceAtLastCloseUsd: 100, msToOpen: 10 * MS_PER_HOUR, ticker: 'SPY' },
      model,
    )
    expect(result.ok && result.estimate.gapPct).toBeCloseTo(1.6, 12)
    expect(result.ok && result.estimate.lowPct).toBeCloseTo(1.0, 12)
    expect(result.ok && result.estimate.highPct).toBeCloseTo(2.4, 12)
  })

  it('says there is not enough data for a bucket without an estimate', () => {
    expect(
      estimateGap({ priceNowUsd: 103, priceAtLastCloseUsd: 100, msToOpen: 5 * MS_PER_HOUR, ticker: 'TSLA' }, model),
    ).toEqual({
      ok: false,
      reason: 'not-enough-data',
    })
  })

  it('gives nothing once the exchange is open, and nothing for a price that is not a price', () => {
    expect(estimateGap({ priceNowUsd: 103, priceAtLastCloseUsd: 100, msToOpen: 0, ticker: 'TSLA' }, model)).toEqual({
      ok: false,
      reason: 'open',
    })
    expect(
      estimateGap({ priceNowUsd: 0, priceAtLastCloseUsd: 100, msToOpen: MS_PER_HOUR, ticker: 'TSLA' }, model),
    ).toEqual({
      ok: false,
      reason: 'not-enough-data',
    })
  })
})

describe('gradeEstimate', () => {
  const estimate = { gapPct: 1.6, lowPct: 0.4, highPct: 3.2 }

  it('measures the error against the gap that happened, from the bell price and the close price', () => {
    const grade = gradeEstimate(estimate, 101, 100)
    expect(grade.actualPct).toBeCloseTo(1, 12)
    expect(grade.errorPct).toBeCloseTo(0.6, 12)
    expect(grade).toMatchObject({ hit: true, inRange: true })
  })

  it('is no hit for the wrong direction or for no gap, and outside the range when the open was beyond it', () => {
    expect(gradeEstimate(estimate, 99, 100)).toMatchObject({ hit: false, inRange: false })
    expect(gradeEstimate(estimate, 100, 100)).toMatchObject({ hit: false, actualPct: 0, inRange: false })
    expect(gradeEstimate(estimate, 105, 100)).toMatchObject({ hit: true, inRange: false })
  })
})
