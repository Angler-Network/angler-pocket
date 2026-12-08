import { describe, expect, it } from 'vitest'

import { computeReaction, reactionFor } from './reaction'

describe('computeReaction', () => {
  it('names the token and computes the move since publication in percent', () => {
    expect(computeReaction('mint', 100, 110)).toEqual({
      mint: 'mint',
      priceAtPublishUsd: 100,
      priceNowUsd: 110,
      changePct: 10,
    })
    expect(computeReaction('mint', 200, 150)?.changePct).toBe(-25)
  })

  it('returns null when a price is missing or not positive', () => {
    expect(computeReaction('mint', null, 1)).toBeNull()
    expect(computeReaction('mint', 1, null)).toBeNull()
    expect(computeReaction('mint', 0, 1)).toBeNull()
    expect(computeReaction('mint', 1, Number.NaN)).toBeNull()
  })
})

describe('reactionFor', () => {
  it('reads the price at publication from the series and returns null without a series', () => {
    const series = { priceAt: (at: Date) => at.getUTCHours(), priceNow: 12 }
    expect(reactionFor('mint', series, new Date('2026-12-08T06:00:00Z'))?.changePct).toBe(100)
    expect(reactionFor('mint', null, new Date())).toBeNull()
  })
})
