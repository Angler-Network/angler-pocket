import type { Holding, NewsItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { filterItems, filterTokens, heldMints, mentionsToken, sortNewestFirst } from './news-shaping'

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

describe('mentionsToken', () => {
  it('trusts the reaction mint over the coin symbol, so a clone with the same symbol gets nothing', () => {
    const news = item('a', '2026-12-08T10:00:00.000Z', ['USDC'], USDC)
    expect(mentionsToken(news, holding(USDC, 'USDC'))).toBe(true)
    expect(mentionsToken(news, holding(CLONE, 'USDC'))).toBe(false)
  })

  it('falls back to the coin symbol, ignoring case, when there is no reaction', () => {
    const news = item('a', '2026-12-08T10:00:00.000Z', ['sol'], null)
    expect(mentionsToken(news, holding(SOL, 'SOL'))).toBe(true)
    expect(mentionsToken(news, holding(USDC, 'USDC'))).toBe(false)
  })
})

describe('filterTokens and filterItems', () => {
  const holdings = [holding(SOL, 'SOL'), holding(USDC, 'USDC'), holding(CLONE, 'BONK')]
  const items = [
    item('sol-news', '2026-12-08T10:00:00.000Z', ['SOL'], SOL),
    item('usdc-news', '2026-12-08T09:00:00.000Z', ['USDC'], null),
  ]

  it('offers a chip only for requested tokens that have news', () => {
    expect(filterTokens(holdings, [SOL, USDC, CLONE], items)).toEqual([
      { mint: SOL, symbol: 'SOL' },
      { mint: USDC, symbol: 'USDC' },
    ])
    expect(filterTokens(holdings, [SOL], items)).toEqual([{ mint: SOL, symbol: 'SOL' }])
  })

  it('filters the feed to one token, or returns all of it', () => {
    expect(filterItems(items, { mint: USDC, symbol: 'USDC' }).map((entry) => entry.id)).toEqual(['usdc-news'])
    expect(filterItems(items, null)).toHaveLength(2)
  })
})
