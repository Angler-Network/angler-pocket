import { afterEach, describe, expect, it, vi } from 'vitest'

import { testConfig } from '../../test-support/helpers'
import type { AnglerNewsItem } from '../angler/schema'
import { createAnglerClient } from '../angler/client'
import { mapNewsItem } from './map'
import type { Market, PriceSeries, TokenInfo } from './market-types'
import { newsForMint, newsForMints } from './service'
import type { NewsSource } from '../angler/source'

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

const SOL: TokenInfo = { mint: 'solMint', symbol: 'SOL', stablecoin: false }
const JUP: TokenInfo = { mint: 'jupMint', symbol: 'JUP', stablecoin: false }
const USDC: TokenInfo = { mint: 'usdcMint', symbol: 'USDC', stablecoin: true }
const NO_SYMBOL: TokenInfo = { mint: 'noSymbolMint', symbol: null, stablecoin: false }

function marketOf(tokens: TokenInfo[], onSeries?: (token: TokenInfo) => void): Market {
  return {
    prices: {
      series(token): Promise<PriceSeries | null> {
        onSeries?.(token)
        return Promise.resolve(
          token.symbol === 'SOL' ? { priceAt: (at) => 100 + at.getUTCHours(), priceNow: 120 } : null,
        )
      },
    },
    tokens: { byMint: (mint) => Promise.resolve(tokens.find((token) => token.mint === mint) ?? null) },
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('mapNewsItem', () => {
  const base = { ...item(7, ['SOL'], '2026-12-08T09:00:00+02:00'), title: '原文', summary_short: '要約。' }

  it('maps the Angler fields to the app contract and normalises the timestamp', () => {
    const mapped = mapNewsItem({ ...base, url: 'https://example.com/a', lang: 'en' }, null)
    expect(mapped).toEqual({
      id: '7',
      title: '原文',
      summary: '要約。',
      url: 'https://example.com/a',
      source: 'example.com',
      coins: ['SOL'],
      importance: 50,
      publishedAt: '2026-12-08T07:00:00.000Z',
      reaction: null,
    })
  })

  it('cleans a wire headline and names the platform of a channel as the source', () => {
    const mapped = mapNewsItem(
      {
        ...base,
        title: '*META EMPLOYEES ARE TESTING PREDICTION-MARKET APP: WSJ $META',
        url: 'https://t.me/marketfeed/1',
      },
      null,
    )
    expect(mapped).toMatchObject({ title: 'Meta employees are testing prediction-market app: WSJ', source: 'Telegram' })
  })

  it('takes the English title and then leaves out the summary, which is in the original language', () => {
    const mapped = mapNewsItem({ ...base, translations: { en: { title: ' English title ' } } }, null)
    expect(mapped).toMatchObject({ title: 'English title', summary: null })
  })

  it('keeps the original title and summary when the English title is empty or null', () => {
    expect(mapNewsItem({ ...base, translations: { en: { title: '  ' } } }, null)).toMatchObject({ title: '原文' })
    expect(mapNewsItem({ ...base, translations: { en: { title: null } } }, null)).toMatchObject({ summary: '要約。' })
  })
})

describe('newsForMints', () => {
  const items = [
    item(1, ['SOL'], '2026-12-08T10:00:00Z'),
    item(2, ['SOL', 'JUP'], '2026-12-08T11:00:00Z'),
    item(3, ['JUP'], '2026-12-08T12:00:00Z'),
    item(4, ['USDC'], '2026-12-08T13:00:00Z'),
  ]
  const deps = { source: source(items), market: marketOf([SOL, JUP, USDC, NO_SYMBOL]) }

  it('merges tokens newest first and names the token of each reaction, by query order', async () => {
    const feed = await newsForMints(deps, ['solMint', 'jupMint'], 10, 20)
    expect(feed.items.map((i) => i.id)).toEqual(['3', '2', '1'])
    expect(feed.items[2]?.reaction).toEqual({
      mint: 'solMint',
      priceAtPublishUsd: 110,
      priceNowUsd: 120,
      changePct: (10 / 110) * 100,
    })
    expect(feed.items[1]?.reaction?.mint).toBe('solMint')
    expect(feed.items[0]?.reaction).toBeNull()
  })

  it('skips unknown mints, stablecoins and tokens without a symbol', async () => {
    const feed = await newsForMints(deps, ['usdcMint', 'other', 'noSymbolMint'], 10, 20)
    expect(feed.items).toEqual([])
  })

  it('asks the price series only for tokens that have an item, and once per token', async () => {
    const asked: string[] = []
    const priced = { source: source(items), market: marketOf([SOL, JUP], (token) => asked.push(token.mint)) }
    await newsForMints(priced, ['solMint', 'jupMint'], 10, 20)
    expect(asked.sort()).toEqual(['jupMint', 'solMint'])
  })

  it('lets stablecoins and unknown mints use no slot when it cuts the list to the cap', async () => {
    const mints = ['usdcMint', 'other', 'solMint', 'jupMint']
    expect((await newsForMints(deps, mints, 10, 1)).items.map((i) => i.id)).toEqual(['2', '1'])
    expect((await newsForMints(deps, mints, 10, 2)).items.map((i) => i.id)).toEqual(['3', '2', '1'])
  })

  it('applies the limit after the merge', async () => {
    const feed = await newsForMints(deps, ['solMint', 'jupMint'], 2, 20)
    expect(feed.items.map((i) => i.id)).toEqual(['3', '2'])
  })

  it('drops the items of a token whose fetch fails, and fails when every fetch fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const flaky: NewsSource = {
      latest: (symbol, limit) =>
        symbol === 'JUP' ? Promise.reject(new Error('down')) : source(items).latest(symbol, limit),
    }
    const partial = await newsForMints({ source: flaky, market: deps.market }, ['solMint', 'jupMint'], 10, 20)
    expect(partial.items.map((i) => i.id)).toEqual(['2', '1'])
    await expect(newsForMints({ source: flaky, market: deps.market }, ['jupMint'], 10, 20)).rejects.toThrow('down')
  })

  it('serves the news without a reaction when the price series fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const market: Market = {
      ...deps.market,
      prices: { series: () => Promise.reject(new Error('rate limited')) },
    }
    const feed = await newsForMints({ source: deps.source, market }, ['solMint'], 10, 20)
    expect(feed.items).toHaveLength(2)
    expect(feed.items.every((i) => i.reaction === null)).toBe(true)
  })
})

describe('newsForMint', () => {
  const deps = { source: source([item(1, ['SOL'], '2026-12-08T10:00:00Z')]), market: marketOf([SOL, USDC, NO_SYMBOL]) }

  it('serves the feed of a known mint', async () => {
    expect((await newsForMint(deps, 'solMint', 10))?.items).toHaveLength(1)
  })

  it('leaves out the items published before `since`', async () => {
    const stories = source([
      item(1, ['SOL'], '2026-12-08T10:00:00Z'),
      item(2, ['SOL'], '2026-11-12T00:00:00Z'),
      item(3, ['SOL'], '2026-11-11T23:59:59Z'),
    ])
    const feed = await newsForMint({ ...deps, source: stories }, 'solMint', 10, new Date('2026-11-12T00:00:00Z'))
    expect(feed?.items.map((i) => i.id)).toEqual(['1', '2'])
  })

  it('returns null for an unknown mint and an empty feed for a stablecoin or a token without a symbol', async () => {
    expect(await newsForMint(deps, 'other', 10)).toBeNull()
    expect((await newsForMint(deps, 'usdcMint', 10))?.items).toEqual([])
    expect((await newsForMint(deps, 'noSymbolMint', 10))?.items).toEqual([])
  })
})

describe('the news of a token from Angler', () => {
  const tag = { type: 'coin', name: 'Solana', symbol: 'SOL', canonical_id: 'SOL', role: 'primary', confidence: 0.99 }
  const story = (id: number, lang: string, publishedAt: string) => ({
    ...item(id, ['SOL'], publishedAt),
    lang,
    source_id: 1,
    late: false,
    entities: [tag],
  })

  it('keeps only the English stories of the last 30 days', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const anglerConfig = { ...testConfig, angler: { baseUrl: 'https://angler.example', apiKey: 'test-key' } }
    const fetchImpl: typeof fetch = () =>
      Promise.resolve(
        Response.json({
          items: [
            story(1, 'en', '2026-12-08T10:00:00Z'),
            story(2, 'hu', '2026-12-08T11:00:00Z'),
            story(3, 'en', '2026-10-01T10:00:00Z'),
          ],
        }),
      )
    const deps = {
      source: createAnglerClient(anglerConfig, fetchImpl),
      market: marketOf([SOL]),
      now: () => Date.parse('2026-12-12T00:00:00Z'),
    }
    const since = new Date(deps.now() - testConfig.news.maxAgeMs)
    expect((await newsForMint(deps, 'solMint', 10, since))?.items.map((i) => i.id)).toEqual(['1'])
  })
})

describe('news of a tokenized stock', () => {
  const AMZNX: TokenInfo = {
    mint: 'amznxMint',
    symbol: 'AMZNX',
    stablecoin: false,
    company: { ticker: 'AMZN', name: 'Amazon.com' },
  }
  const stories = [
    {
      ...item(1, ['AMZNX'], '2026-12-08T10:00:00.000Z'),
      title: 'Serbian factory blasts',
      summary_short: 'Blasts in Serbia. Amazon shares fell.',
    },
    { ...item(2, ['AMZNX'], '2026-12-08T09:00:00.000Z'), title: 'Amazon opens a hub', summary_short: null },
    // The same story tagged with a coin that has no company is kept as Angler tags it.
    { ...item(3, ['AMZNX', 'SOL'], '2026-12-08T08:00:00.000Z'), title: 'Solana outage', summary_short: null },
  ]

  it('keeps the stories that name the company, and a story that a coin of the wallet claims', async () => {
    const feed = await newsForMints(
      { source: source(stories), market: marketOf([AMZNX, SOL]) },
      [AMZNX.mint, SOL.mint],
      10,
      5,
    )
    expect(feed.items.map((entry) => entry.id)).toEqual(['2', '3'])
  })

  it('applies to the news of one token too', async () => {
    const feed = await newsForMint({ source: source(stories), market: marketOf([AMZNX]) }, AMZNX.mint, 10)
    expect(feed?.items.map((entry) => entry.id)).toEqual(['2'])
  })
})
