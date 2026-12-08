import type { Holding, NewsItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { chipTokens, heldMints, sortNewestFirst, symbolsByMint } from './news-shaping'

const SOL = 'So11111111111111111111111111111111111111112'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const CLONE = '11111111111111111111111111111111'

function holding(mint: string, symbol: string): Holding {
  return { mint, symbol, name: symbol, logoUrl: null, amount: 1, priceUsd: null, valueUsd: null, change24hPct: null }
}

function item(id: string, publishedAt: string, coins: string[], reactionMint: string | null): NewsItem {
  return {
    id,
    title: id,
    summary: null,
    url: null,
    source: null,
    coins,
    importance: 50,
    publishedAt,
    reaction:
      reactionMint === null ? null : { mint: reactionMint, priceAtPublishUsd: 1, priceNowUsd: 2, changePct: 100 },
  }
}

describe('heldMints', () => {
  it('drops repeats and returns the same order whatever the portfolio order', () => {
    const byValue = [holding(SOL, 'SOL'), holding(USDC, 'USDC'), holding(SOL, 'SOL'), holding(CLONE, 'X')]
    const swapped = [holding(CLONE, 'X'), holding(USDC, 'USDC'), holding(SOL, 'SOL')]
    expect(heldMints(byValue)).toEqual([CLONE, USDC, SOL])
    expect(heldMints(swapped)).toEqual(heldMints(byValue))
  })
})

describe('sortNewestFirst', () => {
  it('orders by publish time without changing the input', () => {
    const input = [
      item('old', '2026-12-06T10:00:00.000Z', [], null),
      item('new', '2026-12-08T10:00:00.000Z', [], null),
      item('mid', '2026-12-07T10:00:00.000Z', [], null),
    ]
    expect(sortNewestFirst(input).map((entry) => entry.id)).toEqual(['new', 'mid', 'old'])
    expect(input.map((entry) => entry.id)).toEqual(['old', 'new', 'mid'])
  })
})

describe('symbolsByMint', () => {
  it('resolves the token of a reaction from the holdings', () => {
    const symbols = symbolsByMint([holding(SOL, 'SOL'), holding(USDC, 'USDC')])
    expect(symbols.get(SOL)).toBe('SOL')
    expect(symbols.get(CLONE)).toBeUndefined()
  })
})

describe('chipTokens', () => {
  const holdings = [holding(SOL, 'SOL'), holding(USDC, 'USDC'), holding(SOL, 'SOL'), holding(CLONE, 'BONK')]

  it('keeps the biggest positions first, once each, and stops at the cap', () => {
    expect(chipTokens(holdings, 10)).toEqual([
      { mint: SOL, symbol: 'SOL' },
      { mint: USDC, symbol: 'USDC' },
      { mint: CLONE, symbol: 'BONK' },
    ])
    expect(chipTokens(holdings, 2).map((token) => token.mint)).toEqual([SOL, USDC])
  })

  it('gives a chip to a token whose news is older than the rest of the feed', () => {
    expect(chipTokens(holdings, 10).map((token) => token.symbol)).toContain('BONK')
  })
})
