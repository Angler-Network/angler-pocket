import { describe, expect, it } from 'vitest'

import { priceFromCandles } from './price-history'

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
