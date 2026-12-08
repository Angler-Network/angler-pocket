import { describe, expect, it } from 'vitest'

import { followedTickersSchema, toggleTicker } from './followed-tickers'

describe('toggleTicker', () => {
  it('adds a ticker that is not followed and removes one that is', () => {
    expect(toggleTicker(['NVDA'], 'AAPL')).toEqual(['NVDA', 'AAPL'])
    expect(toggleTicker(['NVDA', 'AAPL'], 'NVDA')).toEqual(['AAPL'])
  })
})

describe('followedTickersSchema', () => {
  it('refuses saved data that is not a list of tickers', () => {
    expect(followedTickersSchema.safeParse(['NVDA']).success).toBe(true)
    expect(followedTickersSchema.safeParse({ NVDA: true }).success).toBe(false)
  })
})
