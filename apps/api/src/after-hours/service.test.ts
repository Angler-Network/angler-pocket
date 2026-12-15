import { afterHoursFeedSchema, solanaAddressSchema, type OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { loadMarketState, MarketCalendarRangeError } from '../market/state'
import type { TokenSnapshot } from '../core/token-types'
import type { TickerMapRow } from '../ticker-map/build'
import { address, testConfig } from '../../test-support/helpers'
import type { AfterHoursDeps } from './deps'
import type { EquityNewsItem } from './equity-news'
import { createAfterHoursService } from './service'

const marketState = loadMarketState()
const HOUR_S = 3600
const at = (iso: string) => Date.parse(iso) / 1000

// Tuesday 8 December 2026, 15:00 UTC: XNYS is open, and it closed last on Monday 21:00. The weekend before was closed.
const AS_OF = new Date('2026-12-08T15:00:00Z')
const FRIDAY_CLOSE = '2026-12-04T21:00:00.000Z'
// Monday night, after the close at 21:00: the exchange was closed when the news came out. Tuesday 14:45 was in its session.
const CLOSED_EVENING = '2026-12-07T23:00:00Z'
const OPEN_AFTERNOON = '2026-12-08T14:45:00Z'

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
  title: `${ticker} news ${id}`,
  url: `https://news.test/${id}`,
  summary_short: 'Short',
  source_name: 'Source',
  published_at: publishedAt,
  entities: [{ type: 'equity', name: `${ticker} Inc.`, canonical_id: ticker, role, confidence: 0.99 }],
})

// The token holds three times what its top pool holds: the feed must show the pool, which is where the price comes from.
const snapshot = (mint: string, priceUsd: number | null, topPoolReserveUsd: number | null): TokenSnapshot => ({
  mint,
  symbol: null,
  name: null,
  logoUrl: null,
  priceUsd,
  rawPriceUsd: priceUsd,
  multiplier: 1,
  multiplierSource: 'none',
  change24hPct: null,
  reserveUsd: topPoolReserveUsd === null ? null : topPoolReserveUsd * 3,
  topPoolAddress: null,
  topPoolReserveUsd,
})

const MINT_X = address(1)
const MINT_ON = address(2)

function fakeDeps(overrides: Partial<AfterHoursDeps> = {}): AfterHoursDeps {
  return {
    now: () => AS_OF,
    news: () => Promise.resolve([news(1, '2026-12-05T15:00:00Z'), news(2, CLOSED_EVENING)]),
    isUsListed: (ticker) => Promise.resolve(ticker === 'NVDA' || ticker === 'BF.B'),
    tokens: (ticker) => Promise.resolve(ticker === 'NVDA' ? [row('NVDAx', MINT_X)] : []),
    mappedTokens: () => Promise.resolve([row('NVDAx', MINT_X)]),
    snapshots: (mints) => Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, 123.4, 50_000)]))),
    referencePrices: () => Promise.resolve(new Map()),
    candles: () => Promise.resolve(weekendCandles()),
    bellCandle: () => Promise.resolve([]),
    ...overrides,
  }
}

const service = (deps: AfterHoursDeps) => createAfterHoursService(testConfig, deps, marketState)

describe('after hours feed', () => {
  it('shows news from the closed weekend with the moves since the last close and since the news', async () => {
    const feed = await service(fakeDeps()).feed()
    const item = feed.items.find((entry) => entry.id === '1')
    expect(item).toMatchObject({
      title: 'NVDA news 1',
      summary: 'Short',
      url: 'https://news.test/1',
      source: 'Source',
      publishedAt: '2026-12-05T15:00:00.000Z',
      ticker: 'NVDA',
      company: 'NVDA Inc.',
      closedAtPublish: true,
      closeBeforePublishAt: FRIDAY_CLOSE,
      token: { mint: MINT_X, symbol: 'NVDAx', priceUsd: 123.4, liquidityUsd: 50_000 },
    })
    expect(item?.moveSinceClosePct).toBeCloseTo(21)
    expect(item?.moveSincePublishPct).toBeCloseTo(10)
  })

  it('leaves out a story that only tags the company as its subject, and gives the publisher of one with no source name', async () => {
    const inPassing = {
      ...news(1, CLOSED_EVENING),
      title: 'EU agrees new rules for AI models',
      summary_short: 'Rules apply from 2027.',
    }
    const noSource = { ...news(2, CLOSED_EVENING), source_name: null, url: 'https://www.reuters.com/markets/a' }
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const feed = await service(fakeDeps({ news: () => Promise.resolve([inPassing, noSource]) })).feed()
    expect(feed.items.map((item) => [item.id, item.source])).toEqual([['2', 'reuters.com']])
    expect(log).toHaveBeenCalledWith(expect.stringContaining('1 passing mentions'))
    log.mockRestore()
  })

  it('leaves out a story that names the company only after its first sentence, and shows a wire line as a headline', async () => {
    const serbia = {
      ...news(1, CLOSED_EVENING),
      title: 'Blasts Rip Through Major Serbian Explosives Factory',
      summary_short: 'Blasts ripped through a factory in Serbia. NVDA shares fell after the news.',
    }
    const wire = {
      ...news(2, CLOSED_EVENING),
      title: '*NASDAQ - NVDA JOINS NASDAQ-100 INDEX *NASDAQ - ACME LEAVES INDEX #NVDA • #ACME ...',
      summary_short: 'Nasdaq said Nvidia joins the Nasdaq-100 index.',
      source_name: null,
      url: 'https://t.me/marketfeed/2',
    }
    const feed = await service(fakeDeps({ news: () => Promise.resolve([serbia, wire]) })).feed()
    expect(feed.items.map((item) => [item.id, item.title, item.source])).toEqual([
      ['2', 'NVDA joins Nasdaq-100 index', 'Telegram'],
    ])
  })

  it('leaves out news that came out while the exchange was open, and counts it', async () => {
    const deps = fakeDeps({ news: () => Promise.resolve([news(1, CLOSED_EVENING), news(2, OPEN_AFTERNOON)]) })
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const feed = await service(deps).feed()
    expect(feed.items.map((item) => item.id)).toEqual(['1'])
    expect(feed.items.every((item) => item.closedAtPublish)).toBe(true)
    expect(log).toHaveBeenCalledWith(expect.stringContaining('1 published while the market was open'))
    log.mockRestore()
  })

  // The headline move starts at the last close of the exchange, whatever came before the news. Here the market is open on
  // Tuesday 15:00, so the last close is Monday's; the night after a close is the next test.
  it.each([
    ['an article from the weekend, before the last close', '1', FRIDAY_CLOSE, 21, 10],
    ['an article after the last close', '2', '2026-12-07T21:00:00.000Z', 10, 10],
  ])(
    'measures the headline move from the last close for %s',
    async (_name, id, closeBefore, sinceThatClose, sinceLastClose) => {
      const item = (await service(fakeDeps()).feed()).items.find((entry) => entry.id === id)
      expect(item?.closeBeforePublishAt).toBe(closeBefore)
      expect(item?.market.lastCloseAt).toBe('2026-12-07T21:00:00.000Z')
      expect(item?.moveSinceClosePct).toBeCloseTo(sinceThatClose)
      // The price was 110 at Monday's close and is 121 now.
      expect(item?.moveSinceLastClosePct).toBeCloseTo(sinceLastClose)
    },
  )

  // The dollars and the percent on a card must agree: a user can divide one by the other.
  it('carries the token price at the last close, and the move since the close is made from it', async () => {
    const feed = await service(fakeDeps()).feed()
    const priceNow = weekendCandles().at(-1)?.close ?? 0
    expect(feed.items.length).toBeGreaterThan(0)
    for (const item of feed.items) {
      expect(item.priceAtLastCloseUsd).toBe(110)
      const moveFromPrices = ((priceNow - item.priceAtLastCloseUsd) / item.priceAtLastCloseUsd) * 100
      expect(moveFromPrices.toFixed(2)).toBe(item.moveSinceLastClosePct?.toFixed(2))
    }
  })

  // Tuesday night: the exchange closed at 21:00 UTC, an article from Monday night has Monday's close before it, and the
  // headline move is the one since Tuesday's close (the price was 121 then and is 133.1 now), not the 21% since Monday's.
  it('leads with the move since the close of the same day on a night after it', async () => {
    const night = new Date('2026-12-08T23:00:00Z')
    const candles = weekendCandles().concat(
      [
        at('2026-12-08T15:00:00Z'),
        at('2026-12-08T20:00:00Z'),
        at('2026-12-08T21:00:00Z'),
        at('2026-12-08T22:00:00Z'),
      ].map((time) => {
        // The candle that starts at the close opens at the close price (121) and the evening trades above it.
        const open = time <= at('2026-12-08T21:00:00Z') ? 121 : 133.1
        const close = time < at('2026-12-08T21:00:00Z') ? 121 : 133.1
        return { time, open, high: 133.1, low: 121, close, volume: 1 }
      }),
    )
    const feed = await service(
      fakeDeps({
        now: () => night,
        news: () => Promise.resolve([news(3, CLOSED_EVENING)]),
        candles: () => Promise.resolve(candles),
      }),
    ).feed()
    const item = feed.items[0]
    expect(item?.market).toMatchObject({ isOpen: false, lastCloseAt: '2026-12-08T21:00:00.000Z' })
    expect(item?.closeBeforePublishAt).toBe('2026-12-07T21:00:00.000Z')
    expect(item?.moveSinceClosePct).toBeCloseTo(21)
    expect(item?.moveSinceLastClosePct).toBeCloseTo(10)
  })

  // A company that Angler names primary but is not sure of (a story that merely mentions a stock) is not the story's company.
  it('leaves out news whose company tag is below the confidence floor', async () => {
    const unsure = {
      ...news(7, CLOSED_EVENING),
      entities: [
        { type: 'equity' as const, name: 'NVDA Inc.', canonical_id: 'NVDA', role: 'primary', confidence: 0.7 },
      ],
    }
    const feed = await service(fakeDeps({ news: () => Promise.resolve([news(2, CLOSED_EVENING), unsure]) })).feed()
    expect(feed.items.map((entry) => entry.id)).toEqual(['2'])
  })

  it('states the market at the time of the feed', async () => {
    const feed = await service(fakeDeps()).feed()
    expect(feed.asOf).toBe(AS_OF.toISOString())
    expect(feed.items[0]?.market).toEqual({
      exchange: 'XNYS',
      isOpen: true,
      lastCloseAt: '2026-12-07T21:00:00.000Z',
      lastOpenAt: '2026-12-08T14:30:00.000Z',
      nextOpenAt: '2026-12-09T14:30:00.000Z',
      nextCloseAt: '2026-12-08T21:00:00.000Z',
    })
  })

  describe('the moves around the opening bell', () => {
    // 100 until Tuesday 14:00, 106 until 16:00, then 95.4; after the close 111.3 and then 120. Hourly candles end before asOf.
    const sessionPrice = (time: number) => {
      if (time < at('2026-12-08T14:00:00Z')) return 100
      if (time < at('2026-12-08T16:00:00Z')) return 106
      if (time < at('2026-12-08T21:00:00Z')) return 95.4
      return time < at('2026-12-08T22:00:00Z') ? 111.3 : 120
    }
    const candlesUntil = (asOf: Date): OhlcvCandle[] => {
      const candles: OhlcvCandle[] = []
      for (let time = at('2026-12-07T12:00:00Z'); time < asOf.getTime() / 1000; time += HOUR_S) {
        const price = sessionPrice(time)
        candles.push({ time, open: price, high: price, low: price, close: price, volume: 1 })
      }
      return candles
    }
    // The hourly candle that holds the bell says 106; the quarter hour that starts at the bell opens at 107.
    const BELL_PRICE = 107
    const bellAt = at('2026-12-08T14:30:00Z')
    const bellCandle = vi.fn((_mint: string, startsAt: Date) =>
      Promise.resolve<OhlcvCandle[]>([
        { time: startsAt.getTime() / 1000, open: BELL_PRICE, high: 108, low: 106, close: 107.5, volume: 1 },
      ]),
    )
    const feedAt = async (asOf: string, overrides: Partial<AfterHoursDeps> = {}) => {
      const now = new Date(asOf)
      const deps = fakeDeps({
        now: () => now,
        candles: () => Promise.resolve(candlesUntil(now)),
        bellCandle,
        ...overrides,
      })
      return (await service(deps).feed()).items.find((item) => item.id === '2')
    }

    it.each([
      // Open at 18:00: closed Monday at 100, was 107 at the bell, and fell to 95.4 since.
      { state: 'open', asOf: '2026-12-08T18:00:00Z', toOpen: 7, session: (95.4 / BELL_PRICE - 1) * 100 },
      // Just closed at 21:20: the session went from 107 at the bell to 111.3 at the close. No overnight move shown.
      { state: 'just closed', asOf: '2026-12-08T21:20:00Z', toOpen: null, session: (111.3 / BELL_PRICE - 1) * 100 },
    ])('measures the moves from the price at the bell when the exchange is $state', async (row) => {
      const item = await feedAt(row.asOf)
      expect(bellCandle).toHaveBeenLastCalledWith(expect.any(String), new Date(bellAt * 1000))
      expect(item?.moveToOpenPct ?? null).toEqual(row.toOpen === null ? null : expect.closeTo(row.toOpen, 6))
      expect(item?.moveSessionPct).toBeCloseTo(row.session, 6)
    })

    it('reads no bell price once the close is an hour old', async () => {
      bellCandle.mockClear()
      const item = await feedAt('2026-12-08T23:00:00Z')
      expect(bellCandle).not.toHaveBeenCalled()
      expect(item?.moveSessionPct).toBeNull()
    })

    it.each([
      { why: 'has no candle for the bell', bell: () => Promise.resolve<OhlcvCandle[]>([]) },
      { why: 'fails', bell: () => Promise.reject(new Error('upstream down')) },
    ])('leaves the moves out, not approximate, when the bell read $why', async ({ bell }) => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const item = await feedAt('2026-12-08T18:00:00Z', { bellCandle: bell })
      expect(item).toMatchObject({ moveToOpenPct: null, moveSessionPct: null })
      expect(item?.moveSinceLastClosePct).not.toBeNull()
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
        Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, 1, mint === MINT_ON ? 900_000 : 20_000)]))),
    })
    const feed = await service(deps).feed()
    expect(feed.items.map((item) => item.token.symbol)).toEqual(['NVDAon', 'NVDAon'])
  })

  it('leaves out news about a company that the SEC does not list, and news without a token', async () => {
    const deps = fakeDeps({
      news: () =>
        Promise.resolve([
          news(1, CLOSED_EVENING, 'LLOY.L'),
          news(2, CLOSED_EVENING, 'BF.B'),
          news(3, CLOSED_EVENING, 'NVDA'),
        ]),
    })
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const feed = await service(deps).feed()
    expect(feed.items.map((item) => item.id)).toEqual(['3'])
    expect(log).toHaveBeenCalledWith(expect.stringContaining('left out: 1 non-US, 1 no token, 0 outside the calendar'))
    log.mockRestore()
  })

  it('reads only the company that the news is about', async () => {
    const deps = fakeDeps({ news: () => Promise.resolve([news(1, CLOSED_EVENING, 'NVDA', 'mentioned')]) })
    expect((await service(deps).feed()).items).toEqual([])
  })

  it('leaves out a story whose token has no price history, and counts it', async () => {
    const deps = fakeDeps({
      candles: () => Promise.resolve(null),
      snapshots: (mints) => Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, null, 50_000)]))),
    })
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    expect((await service(deps).feed()).items).toEqual([])
    expect(log).toHaveBeenCalledWith(expect.stringContaining('2 with no move since the close'))
    log.mockRestore()
  })

  it('keeps a story with the moves it has when the prices start after the news but cover the last close', async () => {
    const late = weekendCandles().filter((candle) => candle.time >= at('2026-12-07T20:00:00Z'))
    const item = (await service(fakeDeps({ candles: () => Promise.resolve(late) })).feed()).items.find(
      (entry) => entry.id === '1',
    )
    expect(item?.moveSinceLastClosePct).toBeCloseTo(10)
    expect(item).toMatchObject({ moveSinceClosePct: null, moveSincePublishPct: null })
  })

  // The JNJ of 11 December: a pool of $1.78 priced a $259 stock at $1,918 and the card showed +715%. It is gone, not flagged.
  it.each([
    ['a pool under the floor', 1918.86, 1.78, undefined, 'thin_pool'],
    ['a deep pool far from the Coingecko price', 1918.86, 50_000, 259.17, 'price_gap'],
  ] as const)(
    'leaves a stock with %s out of the feed and lists its stories',
    async (_name, price, reserve, reference, reason) => {
      const deps = fakeDeps({
        snapshots: (mints) => Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, price, reserve)]))),
        referencePrices: (mints) =>
          Promise.resolve(new Map(reference === undefined ? [] : mints.map((mint) => [mint, reference]))),
      })
      const candles = vi.fn((mint: string) => deps.candles(mint))
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const feed = await service({ ...deps, candles }).feed()
      expect(feed.items).toEqual([])
      expect(feed.unreliable).toEqual([
        { id: '1', ticker: 'NVDA', company: 'NVDA Inc.', reason },
        { id: '2', ticker: 'NVDA', company: 'NVDA Inc.', reason },
      ])
      // Nothing of the stock is read or shown.
      expect(candles).not.toHaveBeenCalled()
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(`no reliable price (${reason})`))
      warn.mockRestore()
    },
  )

  // The second guard level: a small gap keeps the stock and carries the all-venue price, so the apps can show both.
  it.each([
    ['a gap of 2.8% above the all-venue price', 120, { priceUsd: 120, gapNoted: true }],
    ['a gap of 0.3%', 123, { priceUsd: 123, gapNoted: false }],
    ['no all-venue price', undefined, null],
  ] as const)('keeps a stock with %s, with its all-venue price', async (_name, reference, expected) => {
    const deps = fakeDeps({
      referencePrices: (mints) =>
        Promise.resolve(new Map(reference === undefined ? [] : mints.map((mint) => [mint, reference]))),
    })
    const feed = await service(deps).feed()
    expect(feed.items).toHaveLength(2)
    expect(feed.unreliable).toEqual([])
    for (const item of feed.items)
      expect(item.allVenues).toEqual(expected === null ? null : expect.objectContaining(expected))
  })

  it('drops a news item that is outside the calendar instead of failing the feed', async () => {
    const deps = fakeDeps({
      news: () => Promise.resolve([news(1, '2020-01-02T14:00:00Z'), news(2, CLOSED_EVENING)]),
    })
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    expect((await service(deps).feed()).items.map((item) => item.id)).toEqual(['2'])
    expect(log).toHaveBeenCalledWith(expect.stringContaining('1 outside the calendar'))
    log.mockRestore()
  })

  it('asks the SEC once for each ticker and reads the news once within the cache time', async () => {
    const readNews = vi.fn(() => Promise.resolve([news(1, '2026-12-05T15:00:00Z'), news(2, CLOSED_EVENING)]))
    const askSec = vi.fn((ticker: string) => Promise.resolve(ticker === 'NVDA'))
    const feed = service(fakeDeps({ news: readNews, isUsListed: askSec }))
    await feed.feed()
    await feed.feed()
    expect(askSec).toHaveBeenCalledTimes(1)
    expect(readNews).toHaveBeenCalledTimes(1)
  })

  // A Coingecko outage is not a verdict on the stocks: none is listed as unreliable, and the feed is built again soon.
  it.each([
    ['the snapshots are not read', 'snapshots', 0],
    ['the reference prices cannot be read', 'reference', 2],
  ] as const)('when %s, keeps the feed for the short time only', async (_name, failing, shown) => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    let down = true
    const base = fakeDeps()
    const deps = fakeDeps({
      snapshots: (mints) => (down && failing === 'snapshots' ? Promise.resolve(new Map()) : base.snapshots(mints)),
      referencePrices: () =>
        down && failing === 'reference'
          ? Promise.reject(new Error('coingecko answered 429'))
          : Promise.resolve(new Map()),
    })
    try {
      const feed = service(deps)
      const outage = await feed.feed()
      expect(outage.items).toHaveLength(shown)
      expect(outage.unreliable).toEqual([])
      down = false
      vi.advanceTimersByTime((testConfig.afterHours.degradedTtlSeconds + 1) * 1000)
      expect((await feed.feed()).items).toHaveLength(2)
    } finally {
      vi.useRealTimers()
      warn.mockRestore()
      log.mockRestore()
    }
  })

  it('fails with the calendar error when the sessions do not reach the time of the feed', async () => {
    const deps = fakeDeps({ now: () => new Date('2031-01-01T15:00:00Z') })
    await expect(service(deps).feed()).rejects.toThrow(MarketCalendarRangeError)
  })

  it('refuses an item that breaks the shared contract, with the field, instead of caching it', async () => {
    const deps = fakeDeps({ tokens: () => Promise.resolve([row('NVDAx', 'not-a-mint')]) })
    await expect(service(deps).feed()).rejects.toThrow(/failed validation: items\.0\.token\.mint/)
  })

  it('reads the candles of many tokens a few at a time', async () => {
    let running = 0
    let peak = 0
    const tickers = Array.from({ length: 10 }, (_, i) => `T${i}`)
    const mints = Array.from({ length: 60 }, (_, i) => address(i + 1))
      .filter((mint) => solanaAddressSchema.safeParse(mint).success)
      .slice(0, tickers.length)
    const deps = fakeDeps({
      news: () => Promise.resolve(tickers.map((ticker, i) => news(i + 1, CLOSED_EVENING, ticker))),
      isUsListed: () => Promise.resolve(true),
      tokens: (ticker) => Promise.resolve([row(`${ticker}x`, mints[Number(ticker.slice(1))] ?? '', ticker)]),
      candles: async () => {
        running += 1
        peak = Math.max(peak, running)
        await new Promise((resolve) => setTimeout(resolve, 5))
        running -= 1
        return weekendCandles()
      },
    })
    expect((await service(deps).feed()).items).toHaveLength(10)
    expect(peak).toBeGreaterThan(1)
    expect(peak).toBeLessThanOrEqual(4)
  })

  describe('when candles fail', () => {
    const failing = () => {
      let calls = 0
      return fakeDeps({
        candles: () => {
          calls += 1
          return calls === 1 ? Promise.reject(new Error('rate limited')) : Promise.resolve(weekendCandles())
        },
      })
    }

    it('serves the feed without the stories it has no moves for, says so in the log, and builds it again after the short time', async () => {
      vi.useFakeTimers()
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
      try {
        const feed = service(failing())
        const first = await feed.feed()
        expect(first.items).toEqual([])
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('rate limited'))
        expect(log).toHaveBeenCalledWith(expect.stringContaining('1 candle reads failed'))
        expect(log).toHaveBeenCalledWith(expect.stringContaining('2 with no move since the close'))

        vi.advanceTimersByTime((testConfig.afterHours.degradedTtlSeconds - 1) * 1000)
        expect(await feed.feed()).toBe(first)
        vi.advanceTimersByTime(2000)
        const second = await feed.feed()
        expect(second.items[0]?.moveSinceClosePct).not.toBeNull()

        vi.advanceTimersByTime((testConfig.afterHours.cacheTtlSeconds - 1) * 1000)
        expect(await feed.feed()).toBe(second)
      } finally {
        vi.useRealTimers()
        warn.mockRestore()
        log.mockRestore()
      }
    })
  })
})
