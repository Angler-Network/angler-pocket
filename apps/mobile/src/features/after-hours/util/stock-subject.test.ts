import type { BoardEntry, MarketState } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { subjectFromEntry } from './stock-subject'

const MARKET: MarketState = {
  exchange: 'XNYS',
  isOpen: false,
  lastCloseAt: '2026-12-11T21:00:00.000Z',
  lastOpenAt: '2026-12-11T14:30:00.000Z',
  nextOpenAt: '2026-12-14T14:30:00.000Z',
  nextCloseAt: '2026-12-14T21:00:00.000Z',
}

describe('subjectFromEntry', () => {
  it('gives a stock with no story what the stock screen reads: the market and the prices of the board', () => {
    const entry = {
      ticker: 'AAPL',
      company: 'Apple',
      token: { mint: 'AAPLMint' },
      priceAtLastCloseUsd: 248,
      moveSinceLastClosePct: 0.8,
      allVenues: null,
    } as BoardEntry
    expect(subjectFromEntry(entry, MARKET)).toEqual({
      ticker: 'AAPL',
      company: 'Apple',
      token: { mint: 'AAPLMint' },
      market: MARKET,
      priceAtLastCloseUsd: 248,
      moveSinceLastClosePct: 0.8,
      allVenues: null,
    })
  })
})
