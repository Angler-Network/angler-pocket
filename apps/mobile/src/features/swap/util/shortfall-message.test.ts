import { describe, expect, it } from 'vitest'

import { shortfallMessage } from './shortfall-message'

describe('shortfallMessage', () => {
  it('says what the wallet holds and what the swap needs', () => {
    expect(shortfallMessage({ held: 0, needed: 10, side: 'buy', symbol: 'USDC' })).toBe(
      'Your wallet holds 0 USDC; this buy needs 10 USDC. Signing needs a funded wallet.',
    )
  })

  it('does not invent a balance that is not known', () => {
    expect(shortfallMessage({ held: null, needed: 2.5, side: 'sell', symbol: 'NVDAx' })).toBe(
      'Your wallet does not hold the 2.5 NVDAx this sell needs. Signing needs a funded wallet.',
    )
  })
})
