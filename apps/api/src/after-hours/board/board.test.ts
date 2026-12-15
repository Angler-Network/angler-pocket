import type { OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { loadMarketState } from '../../market/state'
import type { TokenSnapshot } from '../../core/token-types'
import type { TickerMapRow } from '../../ticker-map/build'
import { sample } from '../../../test-support/samples/ticker-map'
import { testConfig } from '../../../test-support/helpers'
import { createBoardService } from './board'
import type { AfterHoursDeps } from '../deps'

const marketState = loadMarketState()
const HOUR_S = 3600
const at = (iso: string) => Date.parse(iso) / 1000

// Monday 7 December 2026, 23:00 UTC: XNYS closed at 21:00, so the move starts from the price of that hour.
const AS_OF = new Date('2026-12-07T23:00:00Z')
const LAST_CLOSE = '2026-12-07T21:00:00.000Z'

/** A price of `before` up to the candle of the close at 21:00, then `after`, in hourly candles from 19:00 up to the hour before asOf. */
function candles(before: number, after: number): OhlcvCandle[] {
  const list: OhlcvCandle[] = []
  for (let time = at('2026-12-07T19:00:00Z'); time < AS_OF.getTime() / 1000; time += HOUR_S) {
    const price = time <= at(LAST_CLOSE) ? before : after
    list.push({ time, open: price, high: price, low: price, close: price, volume: 1 })
  }
  return list
}

const row = (ticker: string, name: string, mint: string): TickerMapRow => ({
  ticker,
  mint,
  symbol: `${ticker}x`,
  name,
  issuer: 'xstocks-ecosystem',
  logoUrl: null,
})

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
  reserveUsd: null,
  topPoolAddress: null,
  topPoolReserveUsd,
})

// Valid mints, one for each token of the test.
const mintOf = (id: string) => sample(id).solanaMint ?? ''
const NVDA = mintOf('nvidia-xstock')
const NVDA_DEEP = mintOf('nvidia-rstock')
const TSLA = mintOf('berkshire-hathaway-xstock')
const JNJ = mintOf('nvidia-ondo-tokenized-stock')
const THIN = mintOf('nvidia-backpack-securities')
const AVGO = mintOf('nvdia-securitize-tokenized-stock')

const rows = [
  row('NVDA', 'NVIDIA xStock', NVDA),
  row('NVDA', 'NVIDIA (Ondo Tokenized Stock)', NVDA_DEEP),
  row('TSLA', 'Tesla xStock', TSLA),
  row('JNJ', 'Johnson & Johnson xStock', JNJ),
  row('THIN', 'Thin Corp xStock', THIN),
  row('AVGO', 'Broadcom xStock', AVGO),
]
const snapshots = new Map<string, TokenSnapshot>([
  [NVDA, snapshot(NVDA, 100, 20_000)],
  [NVDA_DEEP, snapshot(NVDA_DEEP, 103, 900_000)],
  [TSLA, snapshot(TSLA, 90, 400_000)],
  // The numbers of 11 December: a deep pool that prices JNJ at $1,918 against $259 over all venues.
  [JNJ, snapshot(JNJ, 1918.86, 50_000)],
  [THIN, snapshot(THIN, 5, 100)],
  [AVGO, snapshot(AVGO, 345.82, 328_000)],
])
const history = new Map<string, OhlcvCandle[]>([
  [NVDA_DEEP, candles(100, 103)],
  [TSLA, candles(100, 90)],
  [AVGO, candles(340, 345.82)],
])
const reference = new Map([
  [NVDA_DEEP, 103.2],
  [TSLA, 90],
  [JNJ, 259.42],
  [AVGO, 352],
])

function fakeDeps(overrides: Partial<AfterHoursDeps> = {}) {
  return {
    now: () => AS_OF,
    mappedTokens: () => Promise.resolve(rows),
    snapshots: (mints: readonly string[]) =>
      Promise.resolve(new Map(mints.map((mint) => [mint, snapshots.get(mint) ?? null]))),
    referencePrices: (mints: readonly string[]) =>
      Promise.resolve(
        new Map(mints.flatMap((mint) => (reference.has(mint) ? [[mint, reference.get(mint) ?? 0] as const] : []))),
      ),
    candles: (mint: string) => Promise.resolve(history.get(mint) ?? null),
    ...overrides,
  }
}

const stories = [
  { ticker: 'NVDA', publishedAt: '2026-12-07T22:00:00.000Z' },
  { ticker: 'NVDA', publishedAt: '2026-12-07T21:30:00.000Z' },
  { ticker: 'NVDA', publishedAt: '2026-12-05T15:00:00.000Z' },
  { ticker: 'TSLA', publishedAt: '2026-12-07T22:30:00.000Z' },
]

const board = (deps = fakeDeps()) =>
  createBoardService(testConfig, deps, () => Promise.resolve({ items: stories }), marketState)

describe('the board', () => {
  it('lists the stocks with a reliable price, the largest move since the close first, with the series and the stories', async () => {
    const { items, market, asOf } = await board().board()
    expect(asOf).toBe(AS_OF.toISOString())
    expect(market).toMatchObject({ isOpen: false, lastCloseAt: LAST_CLOSE })
    expect(items.map((entry) => [entry.ticker, entry.company])).toEqual([
      ['TSLA', 'Tesla'],
      ['NVDA', 'NVIDIA'],
      ['AVGO', 'Broadcom'],
    ])
    const [tsla, nvda] = items
    expect(tsla).toMatchObject({ priceAtLastCloseUsd: 100, storiesSinceClose: 1, series: [100, 100, 90] })
    expect(tsla?.moveSinceLastClosePct).toBeCloseTo(-10)
    // Two tokens, one stock: the deepest pool is the stock, and only the stories since the close count.
    expect(nvda).toMatchObject({ token: { mint: NVDA_DEEP, liquidityUsd: 900_000 }, storiesSinceClose: 2 })
    expect(nvda?.moveSinceLastClosePct).toBeCloseTo(3)
  })

  it('reads the move against the price of the row, not an older candle of a thin pool', async () => {
    const newer = new Map(snapshots).set(TSLA, snapshot(TSLA, 91, 400_000))
    const deps = fakeDeps({
      snapshots: (mints: readonly string[]) =>
        Promise.resolve(new Map(mints.map((mint) => [mint, newer.get(mint) ?? null]))),
    })
    const tsla = (await board(deps).board()).items.find((entry) => entry.ticker === 'TSLA')
    expect(tsla?.token.priceUsd).toBe(91)
    expect(tsla?.priceAtLastCloseUsd).toBe(100)
    expect(tsla?.moveSinceLastClosePct).toBeCloseTo((91 / 100 - 1) * 100)
  })

  it('leaves out a stock under the floor and one far from its all-venue price, and keeps a small gap with a note', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { items } = await board().board()
    expect(items.map((entry) => entry.ticker)).not.toContain('THIN')
    expect(items.map((entry) => entry.ticker)).not.toContain('JNJ')
    const avgo = items.find((entry) => entry.ticker === 'AVGO')
    expect(avgo?.allVenues).toMatchObject({ priceUsd: 352, gapNoted: true })
    expect(items.find((entry) => entry.ticker === 'TSLA')?.allVenues).toMatchObject({ gapNoted: false })
    warn.mockRestore()
  })

  it('still serves the board, with no story counts, when the feed cannot be read', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    try {
      const service = createBoardService(
        testConfig,
        fakeDeps(),
        () => Promise.reject(new Error('angler down')),
        marketState,
      )
      const { items } = await service.board()
      expect(items.map((entry) => entry.ticker)).toEqual(['TSLA', 'NVDA', 'AVGO'])
      expect(items.every((entry) => entry.storiesSinceClose === 0)).toBe(true)
    } finally {
      warn.mockRestore()
      log.mockRestore()
    }
  })

  it('has no row for a stock with no candles or no move since the close', async () => {
    const deps = fakeDeps({ candles: (mint) => Promise.resolve(mint === TSLA ? null : (history.get(mint) ?? null)) })
    expect((await board(deps).board()).items.map((entry) => entry.ticker)).toEqual(['NVDA', 'AVGO'])
  })

  it('is built once for the cache time, and again soon when some of its data could not be read', async () => {
    vi.useFakeTimers({ now: AS_OF })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    try {
      let down = true
      const candlesRead = vi.fn((mint: string) =>
        down && mint === TSLA
          ? Promise.reject(new Error('coingecko answered 429'))
          : Promise.resolve(history.get(mint) ?? null),
      )
      const service = board(fakeDeps({ candles: candlesRead }))
      expect((await service.board()).items.map((entry) => entry.ticker)).toEqual(['NVDA', 'AVGO'])
      down = false
      await service.board()
      vi.advanceTimersByTime((testConfig.afterHours.degradedTtlSeconds + 1) * 1000)
      await service.board()
      await vi.waitFor(async () => {
        expect((await service.board()).items.map((entry) => entry.ticker)).toEqual(['TSLA', 'NVDA', 'AVGO'])
      })
      const readsOfTsla = candlesRead.mock.calls.filter(([mint]) => mint === TSLA).length
      expect(readsOfTsla).toBe(2)
    } finally {
      vi.useRealTimers()
      warn.mockRestore()
      log.mockRestore()
    }
  })
})
