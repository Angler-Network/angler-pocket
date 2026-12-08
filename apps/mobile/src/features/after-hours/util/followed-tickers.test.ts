import { describe, expect, it } from 'vitest'

import { toggleTicker } from './followed-tickers'

describe('toggleTicker', () => {
  it('adds a ticker that is not followed and removes one that is', () => {
    expect(toggleTicker(['NVDA'], 'AAPL')).toEqual(['NVDA', 'AAPL'])
    expect(toggleTicker(['NVDA', 'AAPL'], 'NVDA')).toEqual(['AAPL'])
  })
})
