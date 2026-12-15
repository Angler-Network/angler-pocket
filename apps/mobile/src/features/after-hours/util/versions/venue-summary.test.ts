import { describe, expect, it } from 'vitest'

import { venueSummary } from './venue-summary'

describe('venueSummary', () => {
  it('reads like the NVDA venues of 12 December 2026', () => {
    expect(venueSummary({ venueCount: 56, volume24hUsd: 64_471_577.17 })).toBe('56 venues · $64.5M in 24h')
  })

  it('says one venue in the singular', () => {
    expect(venueSummary({ venueCount: 1, volume24hUsd: 812 })).toBe('1 venue · $812 in 24h')
  })
})
