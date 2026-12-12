import type { OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import type { OhlcvQuery } from '../../src/coingecko/client'
import { HOURLY, readHistory } from './history'

const candle = (time: number): OhlcvCandle => ({ time, open: 1, high: 1, low: 1, close: 1, volume: 0 })

/** A pool that has an hourly candle for every hour from `startHour` on, sent newest page first like the endpoint does. */
function pool(startHour: number, endHour: number) {
  return vi.fn(({ beforeTimestamp = Number.POSITIVE_INFINITY, limit }: OhlcvQuery) => {
    const hours: number[] = []
    for (
      let hour = Math.min(endHour, Math.ceil(beforeTimestamp / 3600) - 1);
      hour >= startHour && hours.length < limit;
      hour--
    )
      hours.push(hour)
    return Promise.resolve(hours.reverse().map((hour) => candle(hour * 3600)))
  })
}

describe('readHistory', () => {
  it('pages back until it reaches the start of the window, and joins the pages in order without a repeat', async () => {
    const poolOhlcv = pool(0, 5000)
    const candles = await readHistory({ poolOhlcv }, 'pool', 'mint', HOURLY, 1500 * 3600, 5000 * 3600, 0)
    expect(candles[0]?.time).toBeLessThanOrEqual(1500 * 3600)
    expect(candles.at(-1)?.time).toBe(5000 * 3600)
    expect(new Set(candles.map((c) => c.time)).size).toBe(candles.length)
    expect(candles.every((c, i) => i === 0 || c.time > (candles[i - 1]?.time ?? 0))).toBe(true)
    expect(poolOhlcv).toHaveBeenCalledTimes(4)
  })

  it('stops at the first candle of a young pool instead of asking for ever', async () => {
    const poolOhlcv = pool(4800, 5000)
    const candles = await readHistory({ poolOhlcv }, 'pool', 'mint', HOURLY, 0, 5000 * 3600, 0)
    expect(candles[0]?.time).toBe(4800 * 3600)
    expect(poolOhlcv).toHaveBeenCalledTimes(2)
  })
})
