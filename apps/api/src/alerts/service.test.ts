import type { AfterHoursFeed } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import type { AnglerNewsItem } from '../angler/schema'
import type { Market, TokenInfo } from '../news/market-types'
import type { NewsSource } from '../angler/source'
import { address } from '../../test-support/helpers'
import { createAlertsService } from './service'

const SOL: TokenInfo = { mint: address(1), symbol: 'SOL', stablecoin: false }
const USDC: TokenInfo = { mint: address(2), symbol: 'USDC', stablecoin: true }

const item = (id: number, coins: string[], publishedAt: string): AnglerNewsItem => ({
  id,
  title: `item ${id}`,
  importance_score: 50,
  coins,
  published_at: publishedAt,
})

const items = [
  item(1, ['SOL'], '2026-12-08T11:00:00.000Z'),
  item(2, ['USDC'], '2026-12-08T11:30:00.000Z'),
  item(3, ['SOL', 'USDC'], '2026-12-08T09:00:00.000Z'),
]

const news = {
  source: {
    latest: (symbol, limit) => Promise.resolve(items.filter((i) => i.coins?.includes(symbol)).slice(0, limit)),
  } satisfies NewsSource,
  market: {
    prices: { series: () => Promise.resolve({ priceAt: () => 100, priceNow: 110 }) },
    tokens: { byMint: (mint) => Promise.resolve([SOL, USDC].find((token) => token.mint === mint) ?? null) },
  } satisfies Market,
}

const emptyFeed: AfterHoursFeed = { items: [], unreliable: [], asOf: '2026-12-08T12:00:00.000Z' }
const noStories = () => Promise.resolve(emptyFeed)

const SINCE = new Date('2026-12-08T10:00:00.000Z')

describe('alerts service', () => {
  it('alerts on news about a held token, with the move since publication', async () => {
    const service = createAlertsService({
      stories: noStories,
      news,
      heldTokens: () => Promise.resolve([{ mint: SOL.mint, symbol: 'SOL' }]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    const alerts = await service.alertsFor(address(9), SINCE)
    expect(alerts).toMatchObject([{ id: '1', mint: SOL.mint, symbol: 'SOL', changePct: 10 }])
  })

  it('never alerts on a stablecoin, held or not', async () => {
    const service = createAlertsService({
      stories: noStories,
      news,
      heldTokens: () => Promise.resolve([{ mint: USDC.mint, symbol: 'USDC' }]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    expect(await service.alertsFor(address(9), SINCE)).toEqual([])
  })

  it('leaves out news below the minimum importance', async () => {
    const service = createAlertsService({
      stories: noStories,
      news,
      heldTokens: () => Promise.resolve([{ mint: SOL.mint, symbol: 'SOL' }]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 51,
    })
    expect(await service.alertsFor(address(9), SINCE)).toEqual([])
  })

  it('gives the news of a symbol to the most valuable token that has it', async () => {
    const spam = { mint: address(3), symbol: 'SOL' }
    const service = createAlertsService({
      stories: noStories,
      news,
      heldTokens: () => Promise.resolve([{ mint: SOL.mint, symbol: 'SOL' }, spam]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    expect((await service.alertsFor(address(9), SINCE)).map((alert) => alert.mint)).toEqual([SOL.mint])
  })

  it('counts a mint once and answers nothing for a wallet without tokens', async () => {
    const twice = createAlertsService({
      stories: noStories,
      news,
      heldTokens: () =>
        Promise.resolve([
          { mint: SOL.mint, symbol: 'SOL' },
          { mint: SOL.mint, symbol: 'SOL' },
        ]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    expect(await twice.alertsFor(address(9), SINCE)).toHaveLength(1)

    const empty = createAlertsService({
      stories: noStories,
      news,
      heldTokens: () => Promise.resolve([]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    expect(await empty.alertsFor(address(9), SINCE)).toEqual([])
  })

  describe('a wallet that holds a tokenized stock', () => {
    const AMZNX: TokenInfo = {
      mint: address(3),
      symbol: 'AMZNX',
      stablecoin: false,
      company: { ticker: 'AMZN', name: 'Amazon.com' },
    }
    const story = (id: string, ticker: string, publishedAt: string, moveSincePublishPct: number | null) =>
      ({
        id,
        ticker,
        title: `story ${id}`,
        url: null,
        publishedAt,
        moveSincePublishPct,
      }) as AfterHoursFeed['items'][number]
    const feed = (items: AfterHoursFeed['items']): AfterHoursFeed => ({ ...emptyFeed, items })
    const coinAsked = vi.fn()
    const market = {
      ...news.market,
      tokens: {
        byMint: (mint: string) => Promise.resolve([SOL, USDC, AMZNX].find((token) => token.mint === mint) ?? null),
      },
    } satisfies Market
    const alertsFor = (items: AfterHoursFeed['items'], newsOfCoin: AnglerNewsItem[] = []) =>
      createAlertsService({
        news: {
          market,
          source: {
            latest: (symbol, limit) => {
              coinAsked(symbol)
              return Promise.resolve(newsOfCoin.filter((i) => i.coins?.includes(symbol)).slice(0, limit))
            },
          },
        },
        stories: () => Promise.resolve(feed(items)),
        heldTokens: () =>
          Promise.resolve([
            { mint: AMZNX.mint, symbol: 'AMZNX' },
            { mint: SOL.mint, symbol: 'SOL' },
          ]),
        maxTokens: 10,
        maxMints: 5,
        minImportance: 0,
      }).alertsFor(address(9), SINCE)

    it('alerts on the stories of its company in the feed, with the move since publication, and not on other tickers', async () => {
      const alerts = await alertsFor([
        story('21', 'AMZN', '2026-12-08T11:00:00.000Z', 2.5),
        story('22', 'NVDA', '2026-12-08T11:10:00.000Z', 1),
        story('23', 'AMZN', '2026-12-08T09:00:00.000Z', 3),
        story('24', 'AMZN', '2026-12-08T11:20:00.000Z', null),
      ])
      expect(alerts).toMatchObject([{ id: '21', mint: AMZNX.mint, symbol: 'AMZNX', changePct: 2.5 }])
    })

    it('asks the coin news for the coins only, and shows a story that both ways find once', async () => {
      const solStory = { ...item(21, ['SOL'], '2026-12-08T11:05:00.000Z') }
      const alerts = await alertsFor([story('21', 'AMZN', '2026-12-08T11:00:00.000Z', 2.5)], [solStory])
      expect(coinAsked.mock.calls.flat()).not.toContain('AMZNX')
      expect(alerts.map((alert) => alert.id)).toEqual(['21'])
    })
  })
})
