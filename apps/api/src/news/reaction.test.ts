import { describe, expect, it } from 'vitest'

import { computeReaction, reactionFor } from './reaction'

describe('computeReaction', () => {
  it('computes the move since publication in percent', () => {
    expect(computeReaction(100, 110)).toEqual({ priceAtPublishUsd: 100, priceNowUsd: 110, changePct: 10 })
    expect(computeReaction(200, 150)?.changePct).toBe(-25)
  })

  it('returns null when a price is missing or not positive', () => {
    expect(computeReaction(null, 1)).toBeNull()
    expect(computeReaction(1, null)).toBeNull()
    expect(computeReaction(0, 1)).toBeNull()
    expect(computeReaction(1, Number.NaN)).toBeNull()
  })
})

describe('reactionFor', () => {
  it('returns null instead of throwing when the price source fails', async () => {
    const failing = {
      priceAt: () => Promise.reject(new Error('rate limited')),
      priceNow: () => Promise.resolve(1),
    }
    const token = { symbol: 'SOL', mint: null, stablecoin: false }
    await expect(reactionFor(failing, token, new Date())).resolves.toBeNull()
  })
})
