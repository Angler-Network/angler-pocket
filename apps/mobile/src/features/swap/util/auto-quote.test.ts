import { describe, expect, it } from 'vitest'

import { autoQuoteAmount } from './auto-quote'

describe('autoQuoteAmount', () => {
  const settled = { amountText: '25', settledText: '25', canQuote: true, askedFor: undefined }

  it('asks for the amount once typing has stopped', () => {
    expect(autoQuoteAmount(settled)).toBe('25')
  })

  it('waits while the amount is still changing', () => {
    expect(autoQuoteAmount({ ...settled, amountText: '250', settledText: '25' })).toBeNull()
  })

  it('does not ask for an amount that cannot be quoted, or while a quote is on its way', () => {
    expect(autoQuoteAmount({ ...settled, canQuote: false })).toBeNull()
  })

  // A chip asks at once; a failed or refused quote must not be asked for again on every render.
  it('does not ask twice for the same amount', () => {
    expect(autoQuoteAmount({ ...settled, askedFor: '25' })).toBeNull()
  })

  it('asks again for an amount that differs from the one asked for', () => {
    expect(autoQuoteAmount({ ...settled, askedFor: '10' })).toBe('25')
  })
})
