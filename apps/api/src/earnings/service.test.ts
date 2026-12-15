import { earningsEventsSchema, type OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { loadMarketState, MarketCalendarRangeError } from '../market/state'
import type { TokenSnapshot } from '../core/token-types'
import { SecBusyError, type EarningsFiling } from '../sec/client'
import type { TickerMapRow } from '../ticker-map/build'
import { address, testConfig } from '../../test-support/helpers'
import type { EarningsDeps } from './deps'
import { UpstreamError } from '../core/upstream'
import { createEarningsService, priceAtNow, priceAtRelease } from './service'

const marketState = loadMarketState()
const HOUR_S = 3600
const at = (iso: string) => Date.parse(iso) / 1000
const MINT = address(1)

// Tuesday 17 November 2026: XNYS closed at 21:00 UTC; NVIDIA filed its 8-K at 21:20:51 and the next open is 14:30 UTC.
const RELEASE: EarningsFiling = {
  accession: '0001045810-26-000088',
  acceptedAt: '2026-11-17T21:20:51.000Z',
  url: 'https://www.sec.gov/Archives/edgar/data/1045810/000104581026000088/nvda-20261117.htm',
}

/** Hourly candles of 18:00 to 23:00: the price is 100 up to 21:59 and 105 from 22:00. */
function candles(): OhlcvCandle[] {
  return [18, 19, 20, 21, 22, 23].map((hour, i) => {
    const time = at('2026-11-17T18:00:00Z') + i * HOUR_S
    const price = hour < 22 ? 100 : 105
    return { time, open: price, high: price, low: price, close: price, volume: 1 }
  })
}

/** The candles that a read at 21:45 has: the last one is the hour of the release, still open, at 103 now. */
function candlesOfTheFirstHour(): OhlcvCandle[] {
  return candles()
    .filter((candle) => candle.time <= at('2026-11-17T21:00:00Z'))
    .map((candle) => (candle.time === at('2026-11-17T21:00:00Z') ? { ...candle, close: 103 } : candle))
}

const row = (symbol: string, mint = MINT, ticker = 'NVDA'): TickerMapRow => ({
  ticker,
  mint,
  symbol,
  name: `${ticker} ${symbol}`,
  issuer: 'xstocks-ecosystem',
  logoUrl: null,
})

const snapshot = (mint: string, topPoolReserveUsd: number): TokenSnapshot => ({
  mint,
  symbol: null,
  name: null,
  logoUrl: null,
  priceUsd: 105,
  rawPriceUsd: 105,
  multiplier: 1,
  multiplierSource: 'none',
  change24hPct: null,
  reserveUsd: topPoolReserveUsd * 3,
  topPoolAddress: null,
  topPoolReserveUsd,
})

function fakeDeps(overrides: Partial<EarningsDeps> = {}, asOf = '2026-11-17T22:30:00Z'): EarningsDeps {
  return {
    now: () => new Date(asOf),
    company: (ticker) => Promise.resolve(ticker === 'NVDA' ? { cik: '0001045810', title: 'NVIDIA CORP' } : null),
    earningsFilings: () => Promise.resolve([RELEASE]),
    tokens: () => Promise.resolve([row('NVDAx')]),
    snapshots: (mints) => Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, 50_000)]))),
    referencePrices: () => Promise.resolve(new Map()),
    candles: () => Promise.resolve(candles()),
    ...overrides,
  }
}

const events = (deps: EarningsDeps, tickers: string[] = ['NVDA']) =>
  createEarningsService(5, deps, marketState, testConfig.afterHours).events(tickers)

const SEC_DOWN = new UpstreamError('sec', 'sec responded 503', 503)

describe('earnings events', () => {
  it('starts an event for a release that came after the close, with the move of the token since it', async () => {
    const result = await events(fakeDeps())
    expect(result).toMatchObject({ asOf: '2026-11-17T22:30:00.000Z', unavailable: [] })
    expect(result.events).toHaveLength(1)
    expect(result.events[0]).toMatchObject({
      ticker: 'NVDA',
      company: 'NVIDIA CORP',
      releasedAt: RELEASE.acceptedAt,
      endsAt: '2026-11-18T14:30:00.000Z',
      filingUrl: RELEASE.url,
      token: { mint: MINT, symbol: 'NVDAx', liquidityUsd: 50_000 },
      priceAtReleaseUsd: 100,
    })
    expect(result.events[0]?.moveSinceReleasePct).toBeCloseTo(5)
    expect(earningsEventsSchema.safeParse(result).success).toBe(true)
  })

  // JNJ on 11 December: a $1.78 pool priced the stock at $1,918 against $259, and the event would say +715% since the release.
  it.each([
    ['a pool under the floor', 1.78, undefined],
    ['a deep pool far from Coingecko', 50_000, 20.5],
  ] as const)('starts no event for a stock with %s', async (_name, reserve, reference) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const deps = fakeDeps({
      snapshots: (mints) => Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, reserve)]))),
      referencePrices: (mints) =>
        Promise.resolve(new Map(reference === undefined ? [] : mints.map((mint) => [mint, reference]))),
    })
    expect((await events(deps)).events).toEqual([])
    warn.mockRestore()
  })

  it('starts no event while the reference prices cannot be read', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const deps = fakeDeps({ referencePrices: () => Promise.reject(new Error('coingecko answered 429')) })
    expect((await events(deps)).events).toEqual([])
    warn.mockRestore()
  })

  it('shows the move in the first hour after the release, when the candle of the release is the last one', async () => {
    const deps = fakeDeps({ candles: () => Promise.resolve(candlesOfTheFirstHour()) }, '2026-11-17T21:45:00Z')
    const event = (await events(deps)).events[0]
    expect(event?.priceAtReleaseUsd).toBe(100)
    expect(event?.moveSinceReleasePct).toBeCloseTo(3)
  })

  it('reads the candles back to the release', async () => {
    const readCandles = vi.fn<EarningsDeps['candles']>(() => Promise.resolve(candles()))
    await events(fakeDeps({ candles: readCandles }))
    expect(readCandles).toHaveBeenCalledWith(MINT, new Date(RELEASE.acceptedAt))
  })

  it('ends the event at the next open', async () => {
    expect((await events(fakeDeps({}, '2026-11-18T14:29:00Z'))).events).toHaveLength(1)
    expect((await events(fakeDeps({}, '2026-11-18T14:30:00Z'))).events).toEqual([])
  })

  it('starts no event for a release that came while the market was open', async () => {
    const duringSession = { ...RELEASE, acceptedAt: '2026-11-17T18:00:00.000Z' }
    expect((await events(fakeDeps({ earningsFilings: () => Promise.resolve([duringSession]) }))).events).toEqual([])
  })

  it('starts an event for a release before the open and for one on a weekend', async () => {
    const early = { ...RELEASE, acceptedAt: '2026-11-17T11:00:00.000Z' }
    const earlyResult = await events(
      fakeDeps({ earningsFilings: () => Promise.resolve([early]) }, '2026-11-17T12:00:00Z'),
    )
    expect(earlyResult.events[0]?.endsAt).toBe('2026-11-17T14:30:00.000Z')

    const friday = { ...RELEASE, acceptedAt: '2026-11-20T21:30:00.000Z' }
    const weekend = await events(fakeDeps({ earningsFilings: () => Promise.resolve([friday]) }, '2026-11-22T10:00:00Z'))
    expect(weekend.events[0]?.endsAt).toBe('2026-11-23T14:30:00.000Z')
  })

  it('takes the newest release that is under way', async () => {
    const newer = { ...RELEASE, accession: 'newer', acceptedAt: '2026-11-17T22:00:00.000Z' }
    const result = await events(fakeDeps({ earningsFilings: () => Promise.resolve([newer, RELEASE]) }))
    expect(result.events.map((event) => event.releasedAt)).toEqual([newer.acceptedAt])
  })

  it.each([
    ['a company that the SEC does not list', { company: () => Promise.resolve(null) }],
    ['a company with no token', { tokens: () => Promise.resolve([]) }],
    ['a company with no release', { earningsFilings: () => Promise.resolve([]) }],
  ])('has no event for %s', async (_name, overrides) => {
    expect((await events(fakeDeps(overrides))).events).toEqual([])
  })

  it('asks the SEC only about a ticker that has a token', async () => {
    const company = vi.fn(() => Promise.resolve(null))
    await events(fakeDeps({ company, tokens: () => Promise.resolve([]) }))
    expect(company).not.toHaveBeenCalled()
  })

  it('asks for a share class once, however it is written', async () => {
    const company = vi.fn(() => Promise.resolve({ cik: '0000014693', title: 'BROWN FORMAN CORP' }))
    const tokens = vi.fn(() => Promise.resolve([row('BFBx', MINT, 'BF.B')]))
    const result = await events(fakeDeps({ company, tokens }), ['BF.B', 'bf-b', 'BFB'])
    expect(company).toHaveBeenCalledTimes(1)
    expect(result.events).toHaveLength(1)
  })

  it('takes the token with the deepest pool', async () => {
    const other = address(2)
    const deps = fakeDeps({
      tokens: () => Promise.resolve([row('NVDAx'), row('NVDAon', other)]),
      snapshots: (mints) =>
        Promise.resolve(new Map(mints.map((mint) => [mint, snapshot(mint, mint === other ? 90_000 : 5000)]))),
    })
    expect((await events(deps)).events[0]?.token.symbol).toBe('NVDAon')
  })

  it('names the ticker whose SEC read failed and keeps the events of the others', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const deps = fakeDeps({
      company: (ticker) =>
        ticker === 'BAD' ? Promise.reject(SEC_DOWN) : Promise.resolve({ cik: '0001045810', title: 'NVIDIA CORP' }),
    })
    const result = await events(deps, ['BAD', 'NVDA'])
    expect(result.events.map((event) => event.ticker)).toEqual(['NVDA'])
    expect(result.unavailable).toEqual(['BAD'])
    vi.restoreAllMocks()
  })

  it('fails when the SEC read failed for every ticker, so the app keeps what it has', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    await expect(events(fakeDeps({ company: () => Promise.reject(SEC_DOWN) }))).rejects.toThrow(UpstreamError)
    vi.restoreAllMocks()
  })

  it('fails when the SEC client is too busy to take the requests', async () => {
    await expect(events(fakeDeps({ company: () => Promise.reject(new SecBusyError()) }))).rejects.toThrow(SecBusyError)
  })

  it('has no price and no move when the candles are missing or fail', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    for (const candlesDep of [() => Promise.resolve(null), () => Promise.reject(new Error('rate limited'))]) {
      const event = (await events(fakeDeps({ candles: candlesDep }))).events[0]
      expect(event).toMatchObject({ priceAtReleaseUsd: null, moveSinceReleasePct: null })
    }
    vi.restoreAllMocks()
  })

  it('has no event for a release that is older than the calendar, and fails when the calendar ends before now', async () => {
    const old = { ...RELEASE, acceptedAt: '2020-01-01T21:30:00.000Z' }
    expect((await events(fakeDeps({ earningsFilings: () => Promise.resolve([old]) }))).events).toEqual([])
    const afterTheCalendar = { ...RELEASE, acceptedAt: '2031-01-01T22:00:00.000Z' }
    const deps = fakeDeps({ earningsFilings: () => Promise.resolve([afterTheCalendar]) }, '2031-01-01T22:30:00Z')
    await expect(events(deps)).rejects.toThrow(MarketCalendarRangeError)
  })
})

describe('the prices around a release', () => {
  it('takes the price at the release from the candle that holds it, and the price now from the latest close', () => {
    const release = new Date('2026-11-17T21:20:00Z')
    expect(priceAtRelease(candlesOfTheFirstHour(), release)).toBe(100)
    expect(priceAtNow(candlesOfTheFirstHour(), new Date('2026-11-17T21:45:00Z'))).toBe(103)
  })

  it('reads a time inside an older candle from the open of that candle', () => {
    expect(priceAtNow(candles(), new Date('2026-11-17T22:10:00Z'))).toBe(105)
    expect(priceAtNow(candles(), new Date('2026-11-18T09:00:00Z'))).toBe(105)
  })

  it('has no price before the first candle or without candles', () => {
    expect(priceAtRelease(candles(), new Date('2026-11-17T17:00:00Z'))).toBeNull()
    expect(priceAtRelease(null, new Date())).toBeNull()
  })
})
