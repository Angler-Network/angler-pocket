import { describe, expect, it } from 'vitest'

import { pickCompanies } from '../after-hours/pick'
import type { EquityNewsItem } from '../after-hours/equity-news'
import { address, testConfig } from '../../test-support/helpers'
import { createAnglerClient } from '../angler/client'

const config = { ...testConfig, angler: { baseUrl: 'https://angler.example', apiKey: 'test-key' } }
const { maxCoinTags, maxEquityTags } = config.news

const coinTag = (symbol: string | undefined) => ({ type: 'coin', name: symbol ?? 'Base', symbol, confidence: 0.99 })
const equityTag = (ticker: string) => ({
  type: 'equity' as const,
  name: ticker,
  canonical_id: ticker,
  role: 'primary',
  confidence: 0.99,
})

const range = (count: number) => Array.from({ length: count }, (_, index) => `C${index}`)

// The live counts of 9 December 2026: a promotion tagged 6 coins, a movers post 4 equities, a story about one coin or
// one company 1 to 3.
describe.each([
  { name: 'a story about one coin', symbols: ['SOL'], related: true },
  { name: 'a story that compares coins', symbols: ['SOL', ...range(maxCoinTags - 1)], related: true },
  { name: 'a promotion that lists coins', symbols: ['SOL', ...range(maxCoinTags)], related: false },
  {
    name: 'a roundup with a coin that has no symbol',
    symbols: ['SOL', ...range(maxCoinTags - 1), undefined],
    related: false,
  },
])('news of a coin: $name', ({ symbols, related }) => {
  it(`${related ? 'is' : 'is not'} related to the coin`, async () => {
    const item = {
      id: 1,
      title: 'Title',
      importance_score: 10,
      published_at: '2026-12-08T10:00:00Z',
      entities: symbols.map(coinTag),
    }
    const source = createAnglerClient(config, () => Promise.resolve(Response.json({ items: [item] })))
    expect((await source.latest('SOL', 10)).map((entry) => entry.id)).toEqual(related ? [1] : [])
  })
})

describe.each([
  { name: 'a story about one company', tickers: ['NVDA'], related: true },
  { name: 'a story about several companies', tickers: ['NVDA', ...range(maxEquityTags - 1)], related: true },
  { name: 'a movers roundup', tickers: ['NVDA', ...range(maxEquityTags)], related: false },
])('news of a ticker: $name', ({ tickers, related }) => {
  it(`${related ? 'is' : 'is not'} picked for the company`, async () => {
    const item: EquityNewsItem = {
      id: 1,
      title: 'NVDA in the news',
      url: null,
      published_at: '2026-12-08T10:00:00Z',
      entities: tickers.map(equityTag),
    }
    const token = { ticker: 'NVDA', mint: address(1), symbol: 'NVDAx', name: 'NVDA', issuer: 'xstocks', logoUrl: null }
    const deps = { isUsListed: () => Promise.resolve(true), tokens: () => Promise.resolve([token]) }
    const { picks, roundups } = await pickCompanies(deps, [item], config.news)
    expect(picks.map((pick) => pick.item.id)).toEqual(related ? [1] : [])
    expect(roundups).toBe(related ? 0 : 1)
  })
})
