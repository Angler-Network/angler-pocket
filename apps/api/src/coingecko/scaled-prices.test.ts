import { describe, expect, it } from 'vitest'

import { computeReaction } from '../news/reaction'
import { hourlySeries } from '../news/coingecko-market'
import type { ScaledUiAmount } from '../solana/scaled-ui'
import { adjustCandles, adjustChange24h, adjustPrice } from './scaled-prices'

const HOUR = 3600
const SPLIT_AT = 1_795_000_000
const ms = (seconds: number) => seconds * 1000

// SNDKx: an 8 for 1 split. Before SPLIT_AT the multiplier is 1, from then on 8.
const split: ScaledUiAmount = { multiplier: '1', newMultiplier: '8', newMultiplierEffectiveTimestamp: SPLIT_AT }
// STRCx: a dividend step of 0.03 percent.
const dividend: ScaledUiAmount = {
  multiplier: '1.11117',
  newMultiplier: '1.11154',
  newMultiplierEffectiveTimestamp: SPLIT_AT,
}

const candle = (time: number, price: number) => ({
  time,
  open: price,
  high: price,
  low: price,
  close: price,
  volume: 1,
})

describe('price of one UI token', () => {
  it.each([
    ['a split that is in force', 696.8, split, SPLIT_AT + HOUR, 87.1],
    ['a split that is not yet in force', 87.1, split, SPLIT_AT - HOUR, 87.1],
    ['a dividend step that is in force', 100.34, dividend, SPLIT_AT + HOUR, 100.34 / 1.11154],
    ['a dividend step that is not yet in force', 100.34, dividend, SPLIT_AT - HOUR, 100.34 / 1.11117],
    ['a mint without a scaled UI amount', 130.77, null, SPLIT_AT, 130.77],
  ])('divides the raw price by the multiplier of %s', (_name, raw, scaled, at, shown) => {
    expect(adjustPrice(raw, scaled, ms(at))).toBeCloseTo(shown, 10)
  })

  it('refuses a multiplier of zero: the price would be infinite', () => {
    const broken: ScaledUiAmount = { ...split, newMultiplier: '0' }
    expect(() => adjustPrice(1, broken, ms(SPLIT_AT + 1))).toThrow('not positive')
  })
})

describe('a window across a multiplier step', () => {
  // Hourly raw prices of a stock at 87: the pool prices 8 raw units per UI token after the split.
  const raw = [
    candle(SPLIT_AT - 2 * HOUR, 87),
    candle(SPLIT_AT - HOUR, 87.5),
    candle(SPLIT_AT, 700),
    candle(SPLIT_AT + HOUR, 696.8),
  ]

  it('shows a flat stock as flat: no fake +700 percent move', () => {
    const series = hourlySeries(adjustCandles(raw, split))
    const move = computeReaction(
      'mint',
      series?.priceAt(new Date(ms(SPLIT_AT - 2 * HOUR))) ?? null,
      series?.priceNow ?? null,
    )
    expect(move?.changePct).toBeCloseTo(0.1, 1)

    const unadjusted = hourlySeries(raw)
    const fake = computeReaction(
      'mint',
      unadjusted?.priceAt(new Date(ms(SPLIT_AT - 2 * HOUR))) ?? null,
      unadjusted?.priceNow ?? null,
    )
    expect(fake?.changePct).toBeGreaterThan(700)
  })

  it('divides each candle by the multiplier of its own time', () => {
    const adjusted = adjustCandles(raw, split)
    expect(adjusted.map((c) => c.close)).toEqual([87, 87.5, 87.5, 87.1])
    expect(adjusted[3]).toMatchObject({ open: 87.1, high: 87.1, low: 87.1, volume: 1 })
  })

  it('does not turn a dividend step into a move: the pool price follows the multiplier', () => {
    const steps = [candle(SPLIT_AT - HOUR, 100.3), candle(SPLIT_AT, (100.3 * 1.11154) / 1.11117)]
    const [before, after] = adjustCandles(steps, dividend)
    expect(((after?.close ?? 0) / (before?.close ?? 1) - 1) * 100).toBeCloseTo(0, 10)
  })

  it('leaves the candles of a mint without a scaled UI amount as they are', () => {
    expect(adjustCandles(raw, null)).toEqual(raw)
  })
})

describe('24 hour change', () => {
  const DAY = 86_400

  it('takes a split inside the day out of the change: the raw +700 percent of an 8 for 1 split is flat', () => {
    expect(adjustChange24h(700, split, ms(SPLIT_AT + HOUR))).toBeCloseTo(0, 10)
  })

  it('keeps the change when the multiplier did not move in the day', () => {
    expect(adjustChange24h(-4.2, split, ms(SPLIT_AT + DAY + HOUR))).toBe(-4.2)
    expect(adjustChange24h(-4.2, null, ms(SPLIT_AT))).toBe(-4.2)
  })
})
