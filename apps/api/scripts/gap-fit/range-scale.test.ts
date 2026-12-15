import { describe, expect, it } from 'vitest'

import { stockScales } from './range-scale'
import type { GapSample } from './samples'

const EDGES = [8]
const LINES = [
  { intercept: 0, slope: 1 },
  { intercept: 0, slope: 1 },
]

/** Samples of one stock in one bucket whose gap is the move plus the given misses. */
function samples(ticker: string, hoursToOpen: number, misses: readonly number[]): GapSample[] {
  return misses.map((miss, i) => ({ openAtMs: i, hoursToOpen, movePct: 1, gapPct: 1 + miss, ticker }))
}

describe('stockScales', () => {
  it('gives a stock the line misses by twice as much a scale twice as large, bucket by bucket', () => {
    // Near the open every stock misses by less; the scale compares each stock with the others in the same bucket.
    const train = [
      ...samples('CALM', 1, [0.5, -0.5, 0.5, -0.5]),
      ...samples('WILD', 1, [1, -1, 1, -1]),
      ...samples('CALM', 20, [1, -1, 1, -1]),
      ...samples('WILD', 20, [2, -2, 2, -2]),
    ]
    const scales = stockScales(train, LINES, EDGES, 4)
    expect((scales.WILD ?? 0) / (scales.CALM ?? 1)).toBeCloseTo(2, 12)
  })

  it('leaves out a stock with too few samples, so its scale stays 1', () => {
    const train = [...samples('CALM', 1, [0.5, -0.5, 0.5, -0.5]), ...samples('NEW', 1, [3])]
    expect(stockScales(train, LINES, EDGES, 4)).not.toHaveProperty('NEW')
  })
})
