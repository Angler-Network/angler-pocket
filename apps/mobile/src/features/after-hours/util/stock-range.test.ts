import { describe, expect, it } from 'vitest'

import { sinceClosePoints } from './stock-range'

const HOUR = 3600
const close = '2026-12-04T21:00:00.000Z'
const closeSeconds = Date.parse(close) / 1000
const hourly = [-2, -1, 0, 1, 2, 3].map((hours) => ({ time: closeSeconds + hours * HOUR, close: 130 + hours }))

describe('sinceClosePoints', () => {
  it('starts at the close price and keeps only what traded after the close', () => {
    expect(sinceClosePoints(hourly, close, 131.87)).toEqual([{ time: closeSeconds, close: 131.87 }, ...hourly.slice(3)])
  })

  it.each([
    ['the close is older than the candles', hourly.slice(3), close],
    ['nothing traded since the close', hourly.slice(0, 3), close],
    ['there are no candles', [], close],
  ])('is null when %s', (_name, points, lastCloseAt) => {
    expect(sinceClosePoints(points, lastCloseAt, 131.87)).toBeNull()
  })
})
