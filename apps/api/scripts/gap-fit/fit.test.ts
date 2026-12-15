import { describe, expect, it } from 'vitest'

import { fitBuckets, fitLine, percentile, splitBySession, type FitSettings } from './fit'
import type { GapSample } from './samples'

const sample = (openAtMs: number, hoursToOpen: number, movePct: number, gapPct: number): GapSample => ({
  openAtMs,
  hoursToOpen,
  movePct,
  gapPct,
})
const settings: FitSettings = {
  bucketEdgesHours: [8],
  minSamples: 3,
  testShare: 0.25,
  rangeLowPct: 10,
  maxAbsMovePct: 25,
}

describe('fitLine', () => {
  it('finds the line that the points lie on', () => {
    const line = fitLine([-2, -1, 0, 1, 3].map((x) => ({ movePct: x, gapPct: 0.5 + 0.4 * x })))
    expect(line?.intercept).toBeCloseTo(0.5, 12)
    expect(line?.slope).toBeCloseTo(0.4, 12)
  })

  it('gives the mean and no slope when the move never varies, and nothing for fewer than two points', () => {
    expect(fitLine([1, 1, 1].map((gapPct) => ({ movePct: 2, gapPct })))).toEqual({ intercept: 1, slope: 0 })
    expect(fitLine([{ movePct: 1, gapPct: 1 }])).toBeNull()
  })
})

describe('percentile', () => {
  it('interpolates between the ranks', () => {
    expect(percentile([4, 1, 3, 2], 0)).toBe(1)
    expect(percentile([4, 1, 3, 2], 100)).toBe(4)
    expect(percentile([4, 1, 3, 2], 50)).toBe(2.5)
    expect(percentile([0, 10], 10)).toBe(1)
  })
})

describe('splitBySession', () => {
  it('tests on the newest sessions and fits on the older, never the reverse', () => {
    const samples = [1, 2, 3, 4].flatMap((session) => [sample(session, 1, 0, 0), sample(session, 2, 0, 0)])
    const split = splitBySession(samples, 0.25)
    expect(split.test.map((s) => s.openAtMs)).toEqual([4, 4])
    expect(Math.max(...split.train.map((s) => s.openAtMs))).toBe(3)
    expect([split.trainSessions, split.testSessions]).toEqual([3, 1])
  })
})

describe('fitBuckets', () => {
  // The gap is twice the move so far, plus 0.5 on the newer sessions: the line of the older ones is off by 0.5.
  const older = [1, 2, 3, 4, 5, 6].flatMap((session) =>
    [-2, -1, 1, 2].map((move) => sample(session, 4, move, 2 * move)),
  )
  const newer = [7, 8].flatMap((session) => [-2, -1, 1, 2].map((move) => sample(session, 4, move, 2 * move + 0.5)))
  const { buckets, trainSessions, testSessions } = fitBuckets([...older, ...newer], settings)

  it('fits the line on the older sessions and scores it on the newer', () => {
    expect([trainSessions, testSessions]).toEqual([6, 2])
    const bucket = buckets[0]
    expect(bucket?.line?.slope).toBeCloseTo(2, 10)
    expect(bucket?.line?.intercept).toBeCloseTo(0, 10)
    expect([bucket?.trainSamples, bucket?.testSamples]).toEqual([24, 8])
    expect(bucket?.scores?.model.mae).toBeCloseTo(0.5, 10)
    expect(bucket?.residualLowPct).toBeCloseTo(0.5, 10)
    expect(bucket?.residualHighPct).toBeCloseTo(0.5, 10)
  })

  it('scores the model against the gap being none and against the gap being the move so far', () => {
    const scores = buckets[0]?.scores
    // |gap| over the test samples: 2|m| + 0.5 for m in -2, -1, 1, 2 gives |-3.5|, |-1.5|, 2.5, 4.5.
    expect(scores?.noGap.mae).toBeCloseTo((3.5 + 1.5 + 2.5 + 4.5) / 4, 10)
    expect(scores?.moveSoFar.mae).toBeCloseTo((1.5 + 0.5 + 1.5 + 2.5) / 4, 10)
    expect(scores?.model.hitRate).toBe(1)
    expect(scores?.noGap.hitRate).toBeNull()
  })

  it('has no estimate for a bucket with too few test samples, and none for a bucket with no data', () => {
    expect(buckets[0]?.hasEstimate).toBe(true)
    const fewer = fitBuckets([...older, ...newer], { ...settings, minSamples: 9 })
    expect(fewer.buckets[0]?.hasEstimate).toBe(false)
    expect(buckets[1]).toMatchObject({ fromHours: 8, toHours: null, line: null, hasEstimate: false, scores: null })
  })
})
