import type { OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { change24hOf, periodChangePct, priceRange, toChartPoints } from './chart-points'

const candle = (time: number, close: number): OhlcvCandle => ({
  time,
  open: close,
  high: close,
  low: close,
  close,
  volume: 0,
})

describe('toChartPoints', () => {
  it('orders candles oldest first', () => {
    const points = toChartPoints([candle(300, 3), candle(100, 1), candle(200, 2)])
    expect(points.map((point) => point.time)).toEqual([100, 200, 300])
  })

  it('keeps one point per time, the last candle given', () => {
    expect(toChartPoints([candle(100, 1), candle(100, 5)])).toEqual([{ time: 100, close: 5 }])
  })

  it('drops candles whose close is not a positive number', () => {
    const points = toChartPoints([candle(100, 0), candle(200, Number.NaN), candle(300, 2)])
    expect(points).toEqual([{ time: 300, close: 2 }])
  })

  it('returns no points for no candles', () => {
    expect(toChartPoints([])).toEqual([])
  })
})

describe('periodChangePct', () => {
  it('measures the move from first to last close', () => {
    expect(
      periodChangePct([
        { time: 1, close: 100 },
        { time: 2, close: 150 },
        { time: 3, close: 110 },
      ]),
    ).toBeCloseTo(10)
  })

  it('is null with fewer than two points', () => {
    expect(periodChangePct([])).toBeNull()
    expect(periodChangePct([{ time: 1, close: 100 }])).toBeNull()
  })
})

describe('priceRange', () => {
  it('finds the lowest and highest close', () => {
    expect(
      priceRange([
        { time: 1, close: 3 },
        { time: 2, close: 1 },
        { time: 3, close: 2 },
      ]),
    ).toEqual({ low: 1, high: 3 })
  })

  it('is null without points', () => {
    expect(priceRange([])).toBeNull()
  })
})

// KMNO showed +4.42% in the Portfolio and +3.62% on its token screen: the screen measured its candles, the row Coingecko's change.
describe('change24hOf', () => {
  const day = [
    { time: 1, close: 100 },
    { time: 2, close: 103.62 },
  ]

  it.each([
    ['the holding it was opened from has one: that is the number of the Portfolio row', 4.42, 4.42],
    ['a change of 0 is a value, not a missing one', 0, 0],
    ['the screen has no holding: the move across the 24 h candles', null, 3.62],
  ])('when %s', (_name, fromPortfolio, expected) => {
    expect(change24hOf(fromPortfolio, day)).toBeCloseTo(expected, 6)
  })

  it('is unknown when there is neither', () => {
    expect(change24hOf(null, [])).toBeNull()
  })
})
