import type { ComparisonRow } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import {
  describeGap,
  describeHeadlineGap,
  formatMinutes,
  formatPoints,
  formatWindow,
  gapMinutes,
} from './headline-comparison'

const row = (issuerName: string): ComparisonRow => ({
  mint: '11111111111111111111111111111111',
  symbol: 'nvda',
  issuerName,
  poolAddress: 'ALTP6gug9wv5mFtx2tSU1YYZ1NrEc2chDdMPoJA8f8pu',
  startPriceUsd: 100,
  endPriceUsd: 101,
  movePct: 1,
})
const rows = [row('xStocks'), row('Backpack')] as const

describe('formatPoints', () => {
  it('signs a difference in percentage points and rounds to two decimals', () => {
    expect(formatPoints(0.3141)).toBe('+0.31 pp')
    expect(formatPoints(-1.5)).toBe('−1.50 pp')
  })

  it('gives a difference that rounds to zero no sign', () => {
    expect(formatPoints(0.004)).toBe('0.00 pp')
    expect(formatPoints(-0.004)).toBe('0.00 pp')
  })
})

describe('describeGap', () => {
  it('names the version that is ahead, whichever row it is', () => {
    expect(describeGap(rows, 0.31)).toBe('xStocks is 0.31 pp ahead of Backpack')
    expect(describeGap(rows, -0.5)).toBe('Backpack is 0.50 pp ahead of xStocks')
  })

  it('says the two moved the same when the gap rounds to zero', () => {
    expect(describeGap(rows, 0.004)).toBe('xStocks and Backpack moved the same')
  })
})

describe('formatWindow', () => {
  it('writes both ends in UTC with their dates', () => {
    expect(formatWindow('2026-12-13T13:00:00.000Z', '2026-12-14T03:00:00.000Z')).toBe(
      '2026-12-13 13:00 UTC to 2026-12-14 03:00 UTC',
    )
  })
})

describe('gapMinutes', () => {
  it('counts the minutes from the headline to the first shared price', () => {
    expect(gapMinutes('2026-12-13T12:05:00.000Z', '2026-12-13T13:00:00.000Z')).toBe(55)
  })

  it('rounds a part of a minute and never goes below zero', () => {
    expect(gapMinutes('2026-12-13T12:05:30.000Z', '2026-12-13T13:00:00.000Z')).toBe(55)
    expect(gapMinutes('2026-12-13T13:00:00.000Z', '2026-12-13T13:00:00.000Z')).toBe(0)
    expect(gapMinutes('2026-12-13T13:05:00.000Z', '2026-12-13T13:00:00.000Z')).toBe(0)
  })
})

describe('formatMinutes', () => {
  it('writes minutes alone up to an hour', () => {
    expect(formatMinutes(55)).toBe('55 min')
    expect(formatMinutes(1)).toBe('1 min')
  })

  it('writes hours and minutes over an hour, and hours alone on the hour', () => {
    expect(formatMinutes(60)).toBe('1 h')
    expect(formatMinutes(65)).toBe('1 h 5 min')
    expect(formatMinutes(150)).toBe('2 h 30 min')
  })
})

describe('describeHeadlineGap', () => {
  it('states the headline time, the first shared price time and the gap', () => {
    expect(describeHeadlineGap('2026-12-13T12:05:00.000Z', '2026-12-13T13:00:00.000Z')).toBe(
      'Headline 12:05 UTC, first shared price 13:00 UTC (55 min later)',
    )
  })

  it('writes hours and minutes when the gap is over an hour', () => {
    expect(describeHeadlineGap('2026-12-13T12:05:00.000Z', '2026-12-13T14:10:00.000Z')).toBe(
      'Headline 12:05 UTC, first shared price 14:10 UTC (2 h 5 min later)',
    )
  })

  it('says so when the headline is on the first shared price', () => {
    expect(describeHeadlineGap('2026-12-13T13:00:00.000Z', '2026-12-13T13:00:00.000Z')).toBe(
      'Headline 13:00 UTC, first shared price 13:00 UTC (at the same time)',
    )
  })
})
