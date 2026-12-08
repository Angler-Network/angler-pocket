import { afterHoursFeedSchema, type OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { loadMarketState } from '../market/state'
import type { TokenSnapshot } from '../portfolio/types'
import type { TickerMapRow } from '../ticker-map/build'
import { address, testConfig } from '../testing'
import type { AfterHoursDeps } from './deps'
import type { EquityNewsItem } from './equity-news'
import { createAfterHoursService } from './service'

const marketState = loadMarketState()
const HOUR_S = 3600
const at = (iso: string) => Date.parse(iso) / 1000

// Tuesday 8 December 2026, 15:00 UTC: XNYS is open, and it closed last on Monday 21:00. The weekend before was closed.
const AS_OF = new Date('2026-12-08T15:00:00Z')
const FRIDAY_CLOSE = '2026-12-04T21:00:00.000Z'

/** 100 until Saturday noon, 110 until Tuesday, then 121: hourly candles from Friday evening up to the hour of asOf. */
function weekendCandles(): OhlcvCandle[] {
  const priceAt = (time: number) =>
    time < at('2026-12-05T12:00:00Z') ? 100 : time < at('2026-12-08T00:00:00Z') ? 110 : 121
  const candles: OhlcvCandle[] = []
  for (let time = at('2026-12-04T18:00:00Z'); time < AS_OF.getTime() / 1000; time += HOUR_S) {
    candles.push({
      time,
      open: priceAt(time),
      high: priceAt(time),
      low: priceAt(time),
      close: priceAt(time),
      volume: 1,
    })
  }
  return candles
}

const row = (symbol: string, mint: string, ticker = 'NVDA', issuer = 'xstocks-ecosystem'): TickerMapRow => ({
  ticker,
  mint,
  symbol,
  name: `${ticker} ${symbol}`,
  issuer,
  logoUrl: null,
})

const news = (id: number, publishedAt: string, ticker = 'NVDA', role = 'primary'): EquityNewsItem => ({
  id,
  title: `News ${id}`,
  url: `https://news.test/${id}`,
  summary_short: 'Short',
  source_name: 'Source',
  published_at: publishedAt,
  entities: [{ type: 'equity', name: `${ticker} Inc.`, canonical_id: ticker, role, confidence: 0.99 }],
})

const snapshot = (mint: string, priceUsd: number | null, reserveUsd: number | null): TokenSnapshot => ({
  mint,
  symbol: null,
  name: null,
  logoUrl: null,
  priceUsd,
  change24hPct: null,
  reserveUsd,
  topPoolAddress: null,
})

const MINT_X = address(1)
const MINT_ON = address(2)

function fakeDeps(overrides: Partial<AfterHoursDeps> = {}): AfterHoursDeps {
  return {
    now: () => AS_OF,
    news: () => Promise.resolve([news(1, '2026-12-05T15:00:00Z'), news(2, '2026-12-08T14:45:00Z')]),
    isUsListed: (ticker) => Promise.resolve(ticker === 'NVDA' || ticker === 'BF.B'),
    tokens: (ticker) => Promise.resolve(ticker === 'NVDA' ? [row('NVDAx', MINT_X)] : []),
    snapshots: (mints) => Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, 123.4, 5000)]))),
    candles: () => Promise.resolve(weekendCandles()),
    ...overrides,
  }
}

const service = (deps: AfterHoursDeps) => createAfterHoursService(testConfig, deps, marketState)

describe('after hours feed', () => {
  it('shows news from the closed weekend with the moves since the last close and since the news', async () => {
    const feed = await service(fakeDeps()).feed()
    const item = feed.items.find((entry) => entry.id === '1')
    expect(item).toMatchObject({
      title: 'News 1',
      summary: 'Short',
      url: 'https://news.test/1',
      source: 'Source',
      publishedAt: '2026-12-05T15:00:00.000Z',
      ticker: 'NVDA',
      company: 'NVDA Inc.',
      closedAtPublish: true,
      closeBeforePublishAt: FRIDAY_CLOSE,
      token: { mint: MINT_X, symbol: 'NVDAx', priceUsd: 123.4, liquidityUsd: 5000 },
    })
    expect(item?.moveSinceClosePct).toBeCloseTo(21)
    expect(item?.moveSincePublishPct).toBeCloseTo(10)
  })

  it('keeps news from open hours and says so, with the last close before it', async () => {
    const feed = await service(fakeDeps()).feed()
    const item = feed.items.find((entry) => entry.id === '2')
    expect(item).toMatchObject({ closedAtPublish: false, closeBeforePublishAt: '2026-12-07T21:00:00.000Z' })
    // The price was 110 at Monday's close and is 121 now.
    expect(item?.moveSinceClosePct).toBeCloseTo(10)
  })

  it('states the market at the time of the feed', async () => {
    const feed = await service(fakeDeps()).feed()
    expect(feed.asOf).toBe(AS_OF.toISOString())
    expect(feed.items[0]?.market).toEqual({
      exchange: 'XNYS',
      isOpen: true,
      lastCloseAt: '2026-12-07T21:00:00.000Z',
      nextOpenAt: '2026-12-09T14:30:00.000Z',
    })
  })

  it('answers in the shape of the shared contract', async () => {
    const feed = await service(fakeDeps()).feed()
    expect(afterHoursFeedSchema.safeParse(feed).success).toBe(true)
  })

  it('takes the token with the deepest pool when a ticker has several', async () => {
    const deps = fakeDeps({
      tokens: () => Promise.resolve([row('NVDAx', MINT_X), row('NVDAon', MINT_ON, 'NVDA', 'ondo-tokenized-assets')]),
      snapshots: (mints) =>
        Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, 1, mint === MINT_ON ? 900_000 : 5000)]))),
    })
    const feed = await service(deps).feed()
    expect(feed.items.map((item) => item.token.symbol)).toEqual(['NVDAon', 'NVDAon'])
  })

  it('leaves out news about a company that the SEC does not list, and news without a token', async () => {
    const deps = fakeDeps({
      news: () =>
        Promise.resolve([
          news(1, '2026-12-08T14:00:00Z', 'LLOY.L'),
          news(2, '2026-12-08T14:00:00Z', 'BF.B'),
          news(3, '2026-12-08T14:00:00Z', 'NVDA'),
        ]),
    })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const feed = await service(deps).feed()
    expect(feed.items.map((item) => item.id)).toEqual(['3'])
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('1 items about non-US companies'))
    warn.mockRestore()
  })

  it('reads only the company that the news is about', async () => {
    const deps = fakeDeps({ news: () => Promise.resolve([news(1, '2026-12-08T14:00:00Z', 'NVDA', 'mentioned')]) })
    expect((await service(deps).feed()).items).toEqual([])
  })

  it('has no move and no liquidity when the prices and the pool are unknown', async () => {
    const deps = fakeDeps({
      candles: () => Promise.resolve(null),
      snapshots: (mints) => Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, null, null)]))),
    })
    const item = (await service(deps).feed()).items[0]
    expect(item).toMatchObject({ moveSinceClosePct: null, moveSincePublishPct: null })
    expect(item?.token).toMatchObject({ priceUsd: null, liquidityUsd: null })
  })

  it('has no move when the prices start after the news', async () => {
    const late = weekendCandles().filter((candle) => candle.time >= at('2026-12-08T00:00:00Z'))
    const item = (await service(fakeDeps({ candles: () => Promise.resolve(late) })).feed()).items.find(
      (entry) => entry.id === '1',
    )
    expect(item).toMatchObject({ moveSinceClosePct: null, moveSincePublishPct: null })
  })

  it('drops a news item that is outside the calendar instead of failing the feed', async () => {
    const deps = fakeDeps({
      news: () => Promise.resolve([news(1, '2026-09-01T14:00:00Z'), news(2, '2026-12-08T14:45:00Z')]),
    })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect((await service(deps).feed()).items.map((item) => item.id)).toEqual(['2'])
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('1 outside the calendar'))
    warn.mockRestore()
  })

  it('asks the SEC once for each ticker and reads the news once within the cache time', async () => {
    const readNews = vi.fn(() => Promise.resolve([news(1, '2026-12-05T15:00:00Z'), news(2, '2026-12-08T14:45:00Z')]))
    const askSec = vi.fn((ticker: string) => Promise.resolve(ticker === 'NVDA'))
    const feed = service(fakeDeps({ news: readNews, isUsListed: askSec }))
    await feed.feed()
    await feed.feed()
    expect(askSec).toHaveBeenCalledTimes(1)
    expect(readNews).toHaveBeenCalledTimes(1)
  })
})
