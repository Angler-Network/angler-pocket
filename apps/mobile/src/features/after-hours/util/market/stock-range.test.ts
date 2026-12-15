import { describe, expect, it } from 'vitest'

import { headerMovePct, sinceClosePoints } from './stock-range'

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

describe('headerMovePct', () => {
  it('reads "since close" off the price shown and the close, not off a feed move that is an older read', () => {
    const staleFeedMovePct = -0.81
    const chartPrice = 127.602991
    const move = headerMovePct('close', chartPrice, 128.012419, staleFeedMovePct)
    expect(move).toBeCloseTo(-0.319834, 5)
    expect(move).not.toBeCloseTo(staleFeedMovePct, 1)
  })

  it('follows the point under the finger on "since close"', () => {
    expect(headerMovePct('close', 128.012419, 128.012419, -0.5)).toBe(0)
    expect(headerMovePct('close', 129.292543, 128.012419, -0.5)).toBeCloseTo(1, 5)
  })

  it('gives no number when the close or the price cannot be compared', () => {
    expect(headerMovePct('close', 127.6, 0, -0.5)).toBeNull()
    expect(headerMovePct('close', null, 128, -0.5)).toBeNull()
    expect(headerMovePct('close', Number.NaN, 128, -0.5)).toBeNull()
  })

  it('leaves the other ranges to the move across their line', () => {
    expect(headerMovePct('week', 127.6, 128.01, -3.07)).toBe(-3.07)
    expect(headerMovePct('day', 127.6, 128.01, null)).toBeNull()
  })
})
