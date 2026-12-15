import { describe, expect, it } from 'vitest'

import type { OhlcvCandle } from '@angler-pocket/shared'

import { address } from '../../test-support/helpers'
import { moveBetween } from './move'

const candle = (time: number, close: number): OhlcvCandle => ({
  time,
  open: close,
  high: close,
  low: close,
  close,
  volume: 1,
})
const BEFORE = Date.parse('2026-12-14T00:43:00Z') / 1000
const LATEST = Date.parse('2026-12-14T04:31:00Z') / 1000

describe('moveBetween', () => {
  it('is 100 x (latest / before - 1) and names the end of each minute', () => {
    const move = moveBetween(address(1), { before: candle(BEFORE, 200), latest: candle(LATEST, 190) })
    expect(move).toEqual({
      mint: address(1),
      changePct: -5,
      priceAtFirstUsd: 200,
      priceNowUsd: 190,
      atFirstAt: '2026-12-14T00:44:00.000Z',
      nowAt: '2026-12-14T04:32:00.000Z',
    })
  })

  it('is a rise when the price rose and zero when the minute is the same', () => {
    expect(moveBetween(address(1), { before: candle(BEFORE, 100), latest: candle(LATEST, 125) })?.changePct).toBe(25)
    expect(moveBetween(address(1), { before: candle(BEFORE, 100), latest: candle(BEFORE, 100) })?.changePct).toBe(0)
  })

  it('has no move for a price that is not positive or a latest minute before the first', () => {
    expect(moveBetween(address(1), { before: candle(BEFORE, 0), latest: candle(LATEST, 1) })).toBeNull()
    expect(moveBetween(address(1), { before: candle(BEFORE, 1), latest: candle(LATEST, Number.NaN) })).toBeNull()
    expect(moveBetween(address(1), { before: candle(LATEST, 1), latest: candle(BEFORE, 1) })).toBeNull()
  })
})
