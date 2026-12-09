import { describe, expect, it } from 'vitest'

import { formatPriceNote } from './price-note'

describe('formatPriceNote', () => {
  it.each([
    [{ liquidityUsd: 278_800, multiplier: 1 }, 'Top pool price on Solana · liquidity $278,800.00'],
    [{ liquidityUsd: null, multiplier: 1 }, 'Top pool price on Solana'],
    [{ liquidityUsd: 0, multiplier: 1 }, 'Top pool price on Solana · liquidity No pool'],
    [
      { liquidityUsd: 278_800, multiplier: 1.00616 },
      'Top pool price on Solana · liquidity $278,800.00 · x1.0062 adjusted, Token-2022',
    ],
  ])('%j gives %j', (token, note) => {
    expect(formatPriceNote(token)).toBe(note)
  })
})
