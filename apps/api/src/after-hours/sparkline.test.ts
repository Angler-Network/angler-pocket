import type { OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { sinceCloseSeries } from './sparkline'

const CLOSE = new Date('2026-12-04T21:00:00Z')
const HOUR = 3600

const candle = (hoursAfterClose: number, close: number): OhlcvCandle => ({
  time: CLOSE.getTime() / 1000 + hoursAfterClose * HOUR,
  open: close,
  high: close,
  low: close,
  close,
  volume: 0,
})

describe('the series since the close', () => {
  it('starts at the price at the close, follows the candles after it and ignores those before', () => {
    const candles = [candle(-2, 90), candle(-1, 95), candle(0, 101), candle(1, 102), candle(2, 103)]
    expect(sinceCloseSeries(candles, CLOSE, 100, 30)).toEqual([100, 101, 102, 103])
  })

  it('thins a long weekend to the most points, keeping the first and the last', () => {
    const candles = Array.from({ length: 60 }, (_, hour) => candle(hour, 100 + hour))
    const series = sinceCloseSeries(candles, CLOSE, 99, 30)
    expect(series).toHaveLength(30)
    expect(series[0]).toBe(99)
    expect(series.at(-1)).toBe(159)
    expect([...series].sort((a, b) => a - b)).toEqual(series)
  })

  it('has the price at the close alone when no candle follows it', () => {
    expect(sinceCloseSeries([candle(-1, 95)], CLOSE, 100, 30)).toEqual([100])
  })
})
