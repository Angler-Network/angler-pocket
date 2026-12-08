import { describe, expect, it, vi } from 'vitest'

import { address, testConfig } from '../testing'
import type { CoingeckoClient } from './client'
import { createPriceHistory, priceFromCandles } from './price-history'

const candle = (time: number, open: number, close: number) => ({ time, open, high: open, low: open, close, volume: 1 })

describe('priceFromCandles', () => {
  it('takes the open of the candle that contains the time', () => {
    expect(priceFromCandles([candle(0, 1, 2), candle(60, 3, 4)], 90, 60)).toBe(3)
  })

  it('takes the last close when no trade filled the interval, and ignores future candles', () => {
    expect(priceFromCandles([candle(0, 1, 2), candle(600, 9, 9)], 300, 60)).toBe(2)
    expect(priceFromCandles([candle(600, 9, 9)], 300, 60)).toBeNull()
  })
})

describe('priceAt', () => {
  const mint = address(1)
  const nowMs = 1_800_000_000_000
  const at = nowMs / 1000 - 3 * 86_400

  function setup(poolOhlcv: CoingeckoClient['poolOhlcv'], pool: string | null = 'pool') {
    return createPriceHistory(testConfig, { poolOhlcv }, { topPool: () => Promise.resolve(pool) }, () => nowMs)
  }

  it('asks for the newest candle at or before the time and caches the answer', async () => {
    const poolOhlcv = vi.fn(() => Promise.resolve([candle(at - 30, 7, 8)]))
    const history = setup(poolOhlcv)
    expect(await history.priceAt(mint, at)).toBe(7)
    expect(await history.priceAt(mint, at)).toBe(7)
    expect(poolOhlcv).toHaveBeenCalledTimes(1)
    expect(poolOhlcv).toHaveBeenCalledWith(expect.objectContaining({ unit: 'hour', limit: 1, beforeTimestamp: at + 1 }))
  })

  it('returns null without a pool and when Coingecko fails', async () => {
    expect(await setup(vi.fn(), null).priceAt(mint, at)).toBeNull()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(await setup(() => Promise.reject(new Error('boom'))).priceAt(mint, at)).toBeNull()
    warn.mockRestore()
  })
})
