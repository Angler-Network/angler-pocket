import type { OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { candleFromRow, type OhlcvRow } from '../../src/coingecko/schemas'
import { bellPrice } from '../../src/gap/bell'
import { gapSamples, gapsBetween, indexQuarterHour } from './samples'
import recorded from './samples/nvda-session.json'

// The overnight session of Monday 7 to Tuesday 8 December 2026 for NVDAx, from the recording of 9 December: hourly candles
// around the close at 21:00 UTC, and 15 minute candles from 07:45 UTC up to the bell at 14:30 UTC.
const hourly = (recorded.hourly as OhlcvRow[]).map((row) => candleFromRow(row))
const quarterHour = (recorded.quarterHour as OhlcvRow[]).map((row) => candleFromRow(row))
const session = { closeAt: new Date('2026-12-07T21:00:00Z'), openAt: new Date('2026-12-08T14:30:00Z') }
const BELL_PRICE = 130.69149484284551

describe('the bell price', () => {
  it('is the open of the 15 minute candle that starts at the bell', () => {
    expect(bellPrice(quarterHour, session.openAt)).toBe(BELL_PRICE)
    expect(bellPrice(indexQuarterHour(quarterHour), session.openAt)).toBe(BELL_PRICE)
  })

  it('is not the price of a candle next to it, and is null when the pool has none', () => {
    expect(bellPrice(quarterHour, new Date('2026-12-08T14:45:00Z'))).not.toBe(BELL_PRICE)
    expect(bellPrice(quarterHour, new Date('2026-12-08T03:30:00Z'))).toBeNull()
    expect(bellPrice(null, session.openAt)).toBeNull()
  })
})

describe('gapsBetween', () => {
  it('goes from the close of a session to the open of the next', () => {
    const gaps = gapsBetween([
      { open: Date.parse('2026-12-04T14:30:00Z'), close: Date.parse('2026-12-04T21:00:00Z') },
      { open: Date.parse('2026-12-07T14:30:00Z'), close: Date.parse('2026-12-07T21:00:00Z') },
    ])
    expect(gaps).toEqual([{ closeAt: new Date('2026-12-04T21:00:00Z'), openAt: new Date('2026-12-07T14:30:00Z') }])
  })
})

describe('gapSamples on a recorded overnight session', () => {
  const samples = gapSamples(session, { hourly, quarterHour: indexQuarterHour(quarterHour) }, 25)

  it('gives one sample for each whole hour before the bell that the candles cover, with the gap of the session', () => {
    expect(samples.map((sample) => sample.hoursToOpen)).toEqual([1, 2, 3, 4, 5, 6])
    for (const sample of samples) expect(sample.gapPct).toBeCloseTo(0.0705198692255049, 10)
  })

  it('measures the move since the close at each of those hours', () => {
    const move = (hours: number) => samples.find((sample) => sample.hoursToOpen === hours)?.movePct
    expect(move(1)).toBeCloseTo(1.2301659447276236, 8)
    expect(move(2)).toBeCloseTo(2.4106879831296002, 8)
    expect(move(6)).toBeCloseTo(2.4740982165688763, 8)
  })

  it('gives no sample for a session with no bell candle or no close price', () => {
    const series = { hourly, quarterHour: indexQuarterHour(quarterHour) }
    expect(gapSamples({ ...session, openAt: new Date('2026-12-08T03:30:00Z') }, series, 25)).toEqual([])
    expect(gapSamples({ ...session, closeAt: new Date('2026-11-01T21:00:00Z') }, series, 25)).toEqual([])
  })

  it('leaves out a session that moved more than the limit: a multiplier step or a bad candle', () => {
    const jump: OhlcvCandle[] = quarterHour.map((candle) => ({ ...candle, open: candle.open * 8 }))
    expect(gapSamples(session, { hourly, quarterHour: indexQuarterHour(jump) }, 25)).toEqual([])
  })
})
