import { describe, expect, it } from 'vitest'

import type { AnglerNewsItem } from './angler-schema'
import { mapNewsItem } from './map'
import type { Market } from './market'
import { newsForMint, newsForSymbols } from './service'
import type { NewsSource } from './source'

const item = (id: number, coins: string[], publishedAt: string): AnglerNewsItem => ({
  id,
  title: `item ${id}`,
  importance_score: 50,
  coins,
  published_at: publishedAt,
})

const source = (items: AnglerNewsItem[]): NewsSource => ({
  latest: (symbol, limit) => Promise.resolve(items.filter((i) => i.coins?.includes(symbol)).slice(0, limit)),
})

const SOL = { symbol: 'SOL', mint: 'solMint', stablecoin: false }
const USDC = { symbol: 'USDC', mint: 'usdcMint', stablecoin: true }

const market: Market = {
  prices: {
    priceAt: ({ symbol }, at) => Promise.resolve(symbol === 'SOL' ? 100 + at.getUTCHours() : null),
    priceNow: ({ symbol }) => Promise.resolve(symbol === 'SOL' ? 120 : null),
  },
  tokens: {
    bySymbol: (symbol) =>
      Promise.resolve(symbol === 'USDC' ? USDC : symbol === 'SOL' ? SOL : { symbol, mint: null, stablecoin: false }),
    byMint: (mint) => Promise.resolve(mint === 'solMint' ? SOL : mint === 'usdcMint' ? USDC : null),
  },
}

describe('mapNewsItem', () => {
  it('maps the Angler fields to the app contract and normalises the timestamp', () => {
    const mapped = mapNewsItem(
      {
        ...item(7, ['SOL'], '2026-12-08T09:00:00+02:00'),
        title: '原文',
        translations: { en: { title: 'English title' } },
        summary_short: 'Short.',
        url: 'https://example.com/a',
      },
      null,
    )
    expect(mapped).toEqual({
      id: '7',
      title: 'English title',
      summary: 'Short.',
      url: 'https://example.com/a',
      source: null,
      coins: ['SOL'],
      importance: 50,
      publishedAt: '2026-12-08T07:00:00.000Z',
      reaction: null,
    })
  })
})

describe('newsForSymbols', () => {
  const items = [
    item(1, ['SOL'], '2026-12-08T10:00:00Z'),
    item(2, ['SOL', 'JUP'], '2026-12-08T11:00:00Z'),
    item(3, ['JUP'], '2026-12-08T12:00:00Z'),
    item(4, ['USDC'], '2026-12-08T13:00:00Z'),
  ]

  it('merges symbols without duplicates, newest first, with the reaction of the first matching symbol', async () => {
    const feed = await newsForSymbols({ source: source(items), market }, ['SOL', 'JUP'], 10)
    expect(feed.items.map((i) => i.id)).toEqual(['3', '2', '1'])
    expect(feed.items[2]?.reaction).toEqual({ priceAtPublishUsd: 110, priceNowUsd: 120, changePct: (10 / 110) * 100 })
    expect(feed.items[0]?.reaction).toBeNull()
  })

  it('does not match news for a stablecoin', async () => {
    const feed = await newsForSymbols({ source: source(items), market }, ['USDC'], 10)
    expect(feed.items).toEqual([])
  })

  it('applies the limit after the merge', async () => {
    const feed = await newsForSymbols({ source: source(items), market }, ['SOL', 'JUP'], 2)
    expect(feed.items.map((i) => i.id)).toEqual(['3', '2'])
  })
})

describe('newsForMint', () => {
  const deps = { source: source([item(1, ['SOL'], '2026-12-08T10:00:00Z')]), market }

  it('resolves the mint to its symbol', async () => {
    expect((await newsForMint(deps, 'solMint', 10))?.items).toHaveLength(1)
  })

  it('returns null for an unknown mint and an empty feed for a stablecoin mint', async () => {
    expect(await newsForMint(deps, 'other', 10)).toBeNull()
    expect((await newsForMint(deps, 'usdcMint', 10))?.items).toEqual([])
  })
})
