import type { ComparisonRow } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { describeGap, formatPoints, formatWindow } from './headline-comparison'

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
