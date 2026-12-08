import { describe, expect, it } from 'vitest'

import { formatReactionDetail } from './reaction'

const MINT = 'So11111111111111111111111111111111111111112'

describe('formatReactionDetail', () => {
  it('shows the price at publication and now', () => {
    expect(formatReactionDetail({ mint: MINT, priceAtPublishUsd: 0.82, priceNowUsd: 0.91, changePct: 10.98 })).toBe(
      '$0.82 at publication, $0.91 now',
    )
  })

  it('names the token when the symbol is known', () => {
    expect(
      formatReactionDetail({ mint: MINT, priceAtPublishUsd: 0.82, priceNowUsd: 0.91, changePct: 10.98 }, 'SOL'),
    ).toBe('SOL: $0.82 at publication, $0.91 now')
  })

  it('keeps a sub-cent price readable', () => {
    expect(formatReactionDetail({ mint: MINT, priceAtPublishUsd: 0.000_004, priceNowUsd: 1, changePct: 0 })).toBe(
      '$0.000004 at publication, $1.00 now',
    )
  })
})
