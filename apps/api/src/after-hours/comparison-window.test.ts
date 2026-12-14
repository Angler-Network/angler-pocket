import type { OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { sharedWindow } from './comparison-window'

const HOUR = 3600
// An hour boundary, as the candles of Coingecko lie.
const BASE = 490_000 * HOUR

const candle = (hour: number, close: number): OhlcvCandle => ({
  time: BASE + hour * HOUR,
  open: close,
  high: close,
  low: close,
  close,
  volume: 1,
})
const series = (hours: readonly number[], closeOf: (hour: number) => number) =>
  hours.map((hour) => candle(hour, closeOf(hour)))
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

const first = series(range(0, 9), (hour) => 100 + hour)
const second = series(range(0, 9), (hour) => 200 + 2 * hour)
// Half past the ninth hour: the candle of the ninth hour is still open.
const NOW = BASE + 9 * HOUR + 1800

describe('sharedWindow', () => {
  it('is closed when a series holds two candles of one time', () => {
    const twice = [...first, candle(4, 999)]
    expect(sharedWindow(twice, second, BASE + 2 * HOUR + 300, NOW, HOUR)).toBe('candle_missing')
  })

  it('starts at the first close after the headline and ends at the latest completed candle, the open one left out', () => {
    const window = sharedWindow(first, second, BASE + 2 * HOUR + 300, NOW, HOUR)
    expect(window).toEqual({
      startTime: BASE + 2 * HOUR,
      endTime: BASE + 8 * HOUR,
      startClose: [102, 204],
      endClose: [108, 216],
    })
  })

  it('counts a close at the very second of the headline as after it', () => {
    const window = sharedWindow(first, second, BASE + 3 * HOUR, NOW, HOUR)
    expect(window).toMatchObject({ startTime: BASE + 2 * HOUR, startClose: [102, 204] })
  })

  it('ends at the latest candle that both series have when one is shorter', () => {
    const shorter = series(range(0, 6), (hour) => 200 + 2 * hour)
    expect(sharedWindow(first, shorter, BASE + 2 * HOUR + 300, NOW, HOUR)).toMatchObject({
      endTime: BASE + 6 * HOUR,
      endClose: [106, 212],
    })
  })

  it('is closed when a candle inside the window is missing from either series', () => {
    const hole = series([0, 1, 2, 3, 5, 6, 7, 8, 9], (hour) => 200 + 2 * hour)
    expect(sharedWindow(first, hole, BASE + 2 * HOUR + 300, NOW, HOUR)).toBe('candle_missing')
    expect(sharedWindow(hole, first, BASE + 2 * HOUR + 300, NOW, HOUR)).toBe('candle_missing')
  })

  it('is closed when the first candle of the window is missing, however many follow it', () => {
    const noStart = series(range(3, 9), (hour) => 200 + 2 * hour)
    const reachesBack = [candle(0, 200), candle(1, 202), ...noStart]
    expect(sharedWindow(first, reachesBack, BASE + 2 * HOUR + 300, NOW, HOUR)).toBe('candle_missing')
  })

  it('is closed when the headline is older than the series, since the first close after it is not in it', () => {
    expect(sharedWindow(first, second, BASE - 600, NOW, HOUR)).toBe('candle_missing')
    expect(sharedWindow(first, second, BASE, NOW, HOUR)).toBe('candle_missing')
    const late = series(range(2, 9), (hour) => 200 + 2 * hour)
    expect(sharedWindow(first, late, BASE + HOUR + 300, NOW, HOUR)).toBe('candle_missing')
  })

  it('is closed while no candle has closed after the headline, or only the first one has', () => {
    expect(sharedWindow(first, second, BASE + 9 * HOUR + 600, NOW, HOUR)).toBe('no_close_after_headline')
    expect(sharedWindow(first, second, BASE + 8 * HOUR + 300, NOW, HOUR)).toBe('no_close_after_headline')
  })

  it('is closed for a series with no candle', () => {
    expect(sharedWindow([], second, BASE + 2 * HOUR, NOW, HOUR)).toBe('candle_missing')
  })
})
