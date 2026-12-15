import { readFileSync } from 'node:fs'

import {
  afterHoursFeedSchema,
  alertsSchema,
  newsFeedSchema,
  ohlcvCandleSchema,
  portfolioSchema,
  swapResponseSchema,
} from '@angler-pocket/shared'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { createApp } from '../app'
import { loadDataset } from '../demo/load'
import { fixturesDir } from '../demo/schema'
import { recordedUpstreams } from '../../test-support/recorded-upstreams'
import { WSOL_MINT } from '../solana/constants'
import { testConfig } from '../../test-support/helpers'
import type { Fetch } from '../core/upstream'
import { MS_PER_DAY } from '../core/time'

/**
 * Live mode through the real handlers, with the network boundary (Coingecko, Angler, the Solana RPC, Jupiter and the SEC)
 * answered from the recorded fixtures. The demo reads the same recording by another code path, so each route must give
 * the same numbers in both; where a number is one that a user reads, it is also worked out here from the raw fixture.
 */
const liveConfig = {
  ...testConfig,
  demo: false,
  angler: { baseUrl: 'https://angler.test', apiKey: 'angler-key' },
}

const recordingTime = (path: string): Date =>
  new Date((JSON.parse(readFileSync(`${fixturesDir}${path}`, 'utf8')) as { recordedAt: string }).recordedAt)
// The recorder can record the feed on its own, so the two files can have different recording times.
const recordedAt = recordingTime('after-hours.json')
const newsRecordedAt = recordingTime('manifest.json')
const dataset = loadDataset(fixturesDir)
const wallet = dataset.wallet?.wallet ?? ''
const stockMint =
  (JSON.parse(readFileSync(`${fixturesDir}after-hours.json`, 'utf8')) as { tokens: { mint: string }[] }).tokens[0]
    ?.mint ?? ''

let live: ReturnType<typeof createApp>
let demo: ReturnType<typeof createApp>

beforeAll(() => {
  // Only the clock is faked, so the live path computes at the time of the recording, like the demo of the feed.
  vi.useFakeTimers({ now: recordedAt, toFake: ['Date'] })
  vi.stubGlobal('fetch', recordedUpstreams())
  live = createApp(liveConfig)
  demo = createApp(testConfig)
})

afterAll(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const get = async (app: typeof live, path: string): Promise<unknown> => {
  const response = await app.request(path)
  expect(response.status, path).toBe(200)
  return response.json()
}

describe('live mode on the recorded upstreams', () => {
  it('says that it is not the demo', async () => {
    expect(await get(live, '/health')).toMatchObject({ status: 'ok', demo: false })
  })

  it('values each holding as the balance times the price of the recording, and the wallet as their sum', async () => {
    const balances = new Map(dataset.wallet?.balances.map((balance) => [balance.mint, balance.amount]))
    const snapshots = new Map([...dataset.snapshots])
    const portfolio = portfolioSchema.parse(await get(live, `/portfolio/${wallet}`))
    const fromDemo = portfolioSchema.parse(await get(demo, `/portfolio/${wallet}`))
    const demoPrices = new Map(fromDemo.holdings.map((holding) => [holding.mint, holding.priceUsd ?? 0]))
    expect(portfolio.holdings.length).toBeGreaterThan(0)
    expect(portfolio.holdings.map((holding) => holding.mint)).toEqual(fromDemo.holdings.map((holding) => holding.mint))
    for (const holding of portfolio.holdings) {
      expect(holding.valueUsd).toBeCloseTo((balances.get(holding.mint) ?? 0) * (holding.priceUsd ?? 0), 6)
      const snapshot = snapshots.get(holding.mint)
      // A Token-2022 stock is priced per UI token with the multiplier in force at a moment: the recording took it at the
      // real time of the recording, live mode here at the faked clock, so the two can differ in the fourth digit.
      if (snapshot?.multiplierSource === 'token-2022 scaledUiAmountConfig') {
        expect(Math.abs((holding.priceUsd ?? 0) / (demoPrices.get(holding.mint) ?? 1) - 1)).toBeLessThan(0.001)
      } else {
        expect(holding.priceUsd).toBeCloseTo(snapshot?.priceUsd ?? 0, 6)
      }
    }
    expect(portfolio.totalValueUsd).toBeCloseTo(
      portfolio.holdings.reduce((sum, holding) => sum + (holding.valueUsd ?? 0), 0),
      6,
    )
  })

  it('serves the candles of a held token oldest first, 15 minutes apart, as the demo does', async () => {
    const mint = dataset.wallet?.balances.find((balance) => balance.mint !== WSOL_MINT)?.mint
    const path = `/tokens/${mint}/ohlcv?timeframe=24h`
    const fromLive = ohlcvCandleSchema.array().parse(await get(live, path))
    const fromDemo = ohlcvCandleSchema.array().parse(await get(demo, path))
    const gaps = fromLive.slice(1).map((candle, i) => candle.time - (fromLive[i]?.time ?? 0))
    expect(fromLive.length).toBeGreaterThan(10)
    expect(new Set(gaps)).toEqual(new Set([15 * 60]))
    expect(fromLive.map((candle) => candle.close)).toEqual(fromDemo.map((candle) => candle.close))
  })

  it('serves the news of a token like the demo, with the same price reactions', async () => {
    vi.setSystemTime(newsRecordedAt)
    const path = `/news?mints=${WSOL_MINT}&limit=5`
    const fromLive = newsFeedSchema.parse(await get(live, path))
    const fromDemo = newsFeedSchema.parse(await get(demo, path))
    expect(fromLive.items.some((item) => item.reaction !== null)).toBe(true)
    expect(fromLive.items).toEqual(fromDemo.items)
  })

  it('serves the news of one token, newest first, like the demo', async () => {
    vi.setSystemTime(newsRecordedAt)
    const path = `/tokens/${WSOL_MINT}/news?limit=5`
    const fromLive = newsFeedSchema.parse(await get(live, path))
    const times = fromLive.items.map((item) => Date.parse(item.publishedAt))
    expect(fromLive.items.length).toBeGreaterThan(0)
    expect(times).toEqual([...times].sort((a, b) => b - a))
    expect(fromLive).toEqual(newsFeedSchema.parse(await get(demo, path)))
  })

  it('alerts a wallet with the same news and price moves as the demo', async () => {
    // A held stock takes its stories from the feed, which is built at the time of its own recording and then cached.
    vi.setSystemTime(recordedAt)
    const path = `/alerts?wallet=${wallet}&since=${new Date(newsRecordedAt.getTime() - 30 * MS_PER_DAY).toISOString()}`
    const fromLive = alertsSchema.parse(await get(live, path))
    expect(fromLive.items.length).toBeGreaterThan(0)
    expect(fromLive).toEqual(alertsSchema.parse(await get(demo, path)))
  })

  it('gives the After Hours feed of the demo from Angler, the SEC and Coingecko', async () => {
    vi.setSystemTime(recordedAt)
    const fromLive = afterHoursFeedSchema.parse(await get(live, '/after-hours'))
    expect(fromLive.items.length).toBeGreaterThan(0)
    const fromDemo = afterHoursFeedSchema.parse(await get(demo, '/after-hours'))
    // The recorded upstreams hand out prices that are per UI token already, so no mint is scaled again: the raw price and
    // the multiplier of a scaled stock are the only fields that differ from the recording.
    const scaling = ['rawPriceUsd', 'multiplier', 'multiplierSource']
    const unscaled = (feed: typeof fromLive) => ({
      ...feed,
      items: feed.items.map((item) => ({
        ...item,
        token: Object.fromEntries(Object.entries(item.token).filter(([field]) => !scaling.includes(field))),
      })),
    })
    expect(unscaled(fromLive)).toEqual(unscaled(fromDemo))
  })

  it('quotes a buy of a tokenized stock: what the user pays, what they get and the route', async () => {
    const response = await live.request('/swap', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ taker: wallet, mint: stockMint, side: 'buy', amount: '10' }),
    })
    expect(response.status).toBe(200)
    const swap = swapResponseSchema.parse(await response.json())
    // 10 of the quote token (6 decimals) buy 3 times the raw amount of the stock (8 decimals) on the recorded route.
    expect(swap.quote).toMatchObject({ spendAmount: 10, receiveAmount: 0.3, route: ['Recorded route'] })
    expect(swap.transaction).not.toBe('')
  })

  it('refuses a swap of a token that is not a tokenized stock', async () => {
    const response = await live.request('/swap', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ taker: wallet, mint: WSOL_MINT, side: 'buy', amount: '1' }),
    })
    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({ error: 'unsupported_mint' })
  })
})

describe('live mode when Coingecko is down', () => {
  const recorded = recordedUpstreams()
  const coingeckoDown: Fetch = (input, init) =>
    new URL(input instanceof Request ? input.url : input).hostname === 'coingecko.test'
      ? Promise.resolve(new Response('down', { status: 503 }))
      : recorded(input, init)

  it.each([
    ['/portfolio/:wallet', `/portfolio/${wallet}`],
    ['/news', `/news?mints=${WSOL_MINT}`],
    ['/alerts', `/alerts?wallet=${wallet}&since=${recordedAt.toISOString()}`],
    ['/after-hours', '/after-hours'],
  ])('%s answers 502 upstream_unavailable, not a 500 and not an empty answer', async (_route, path) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.stubGlobal('fetch', coingeckoDown)
    const app = createApp(liveConfig)
    const response = await app.request(path)
    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({ error: 'upstream_unavailable' })
    vi.stubGlobal('fetch', recorded)
    vi.restoreAllMocks()
  })
})
