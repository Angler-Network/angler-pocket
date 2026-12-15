import { versionComparisonSchema, type OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import type { TokenSnapshot } from '../../core/token-types'
import type { TickerMapRow } from '../../ticker-map/build'
import { address } from '../../../test-support/helpers'
import { createVersionComparison } from './version-comparison'

const HOUR = 3600
const BASE = 490_000 * HOUR

const [XSTOCK, BACKPACK, THIN, THIRD] = [address(1), address(2), address(3), address(4)]
const POOLS: Record<string, string> = {
  [XSTOCK]: 'ALTP6gug9wv5mFtx2tSU1YYZ1NrEc2chDdMPoJA8f8pu',
  [BACKPACK]: '6yqHep7MGiy3tTkQv54BkjiATGdVszWZCp36j1VPCsF3',
  [THIN]: 'gEGtLTPNQ7jcg25zTetkbmF7teoDLcrfTnQfmn2ondo',
  [THIRD]: 'NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv',
}
const GUARD = { liquidityFloorUsd: 10_000, maxReferenceGapPct: 5, noteReferenceGapPct: 1 }

const row = (symbol: string, issuer: string, mint: string): TickerMapRow => ({
  ticker: 'NVDA',
  mint,
  symbol,
  name: `NVIDIA ${symbol}`,
  issuer,
  logoUrl: null,
})
const snapshot = (mint: string, liquidity: number, pool: string | null = POOLS[mint] ?? null) =>
  ({
    mint,
    symbol: null,
    name: null,
    logoUrl: null,
    priceUsd: 128,
    rawPriceUsd: 128,
    multiplier: 1,
    multiplierSource: 'none',
    change24hPct: null,
    reserveUsd: liquidity,
    topPoolAddress: pool,
    topPoolReserveUsd: liquidity,
    volume24hUsd: null,
  }) satisfies TokenSnapshot

const candles = (closeOf: (hour: number) => number, hours = 10): OhlcvCandle[] =>
  Array.from({ length: hours }, (_, hour) => {
    const close = closeOf(hour)
    return { time: BASE + hour * HOUR, open: close, high: close, low: close, close, volume: 1 }
  })

const rows = [
  row('nvdax', 'xstocks-ecosystem', XSTOCK),
  row('nvda', 'backpack', BACKPACK),
  row('nvdar', 'remora', THIN),
]
const series = new Map<string, OhlcvCandle[] | null>([
  [XSTOCK, candles((hour) => 100 + hour)],
  [BACKPACK, candles((hour) => 200 + 0.5 * hour)],
])
const snapshots = new Map<string, TokenSnapshot | null>([
  [XSTOCK, snapshot(XSTOCK, 2_000_000)],
  [BACKPACK, snapshot(BACKPACK, 400_000)],
  [THIN, snapshot(THIN, 900)],
])

const deps = (overrides: Partial<Parameters<typeof createVersionComparison>[0]> = {}) => ({
  now: () => new Date((BASE + 9 * HOUR + 1800) * 1000),
  tokens: (ticker: string) => Promise.resolve(ticker === 'NVDA' ? rows : []),
  snapshots: () => Promise.resolve(snapshots),
  referencePrices: () => Promise.resolve(new Map<string, number>()),
  candles: (mint: string) => Promise.resolve(series.get(mint) ?? null),
  ...overrides,
})
const since = new Date((BASE + 2 * HOUR + 300) * 1000)

describe('createVersionComparison', () => {
  it('moves both versions over the same window and gives the gap in percentage points', async () => {
    const answer = await createVersionComparison(deps(), GUARD)('NVDA', since)
    expect(versionComparisonSchema.parse(answer)).toMatchObject({
      status: 'open',
      ticker: 'NVDA',
      since: since.toISOString(),
      startAt: new Date((BASE + 3 * HOUR) * 1000).toISOString(),
      endAt: new Date((BASE + 9 * HOUR) * 1000).toISOString(),
    })
    if (answer?.status !== 'open') throw new Error('the comparison is closed')
    const [xstock, backpack] = answer.rows
    expect(xstock).toMatchObject({
      mint: XSTOCK,
      issuerName: 'xStocks',
      poolAddress: POOLS[XSTOCK],
      startPriceUsd: 102,
      endPriceUsd: 108,
    })
    expect(xstock.movePct).toBeCloseTo((6 / 102) * 100, 10)
    expect(backpack).toMatchObject({
      mint: BACKPACK,
      poolAddress: POOLS[BACKPACK],
      startPriceUsd: 201,
      endPriceUsd: 204,
    })
    expect(backpack.movePct).toBeCloseTo((3 / 201) * 100, 10)
    expect(answer.gapPp).toBeCloseTo((6 / 102) * 100 - (3 / 201) * 100, 10)
  })

  it('leaves out a version that the stock guard does not keep, and compares the two deepest of the rest', async () => {
    const third = new Map(snapshots).set(THIRD, snapshot(THIRD, 300_000))
    const more = [...rows, row('nvdaon', 'ondo-tokenized-assets', THIRD)]
    const answer = await createVersionComparison(
      deps({ tokens: () => Promise.resolve(more), snapshots: () => Promise.resolve(third) }),
      GUARD,
    )('NVDA', since)
    if (answer?.status !== 'open') throw new Error('the comparison is closed')
    expect(answer.rows.map((entry) => entry.mint)).toEqual([XSTOCK, BACKPACK])
  })

  it('is closed with fewer than two reliable versions', async () => {
    const onlyOne = new Map(snapshots).set(BACKPACK, snapshot(BACKPACK, 900))
    const answer = await createVersionComparison(deps({ snapshots: () => Promise.resolve(onlyOne) }), GUARD)(
      'NVDA',
      since,
    )
    expect(answer).toEqual({ status: 'closed', ticker: 'NVDA', reason: 'fewer_than_two_versions' })
    const noPool = new Map(snapshots).set(BACKPACK, snapshot(BACKPACK, 400_000, null))
    expect(
      await createVersionComparison(deps({ snapshots: () => Promise.resolve(noPool) }), GUARD)('NVDA', since),
    ).toMatchObject({ status: 'closed', reason: 'fewer_than_two_versions' })
  })

  it('is closed when a pool has no candles or one of them is missing, and shows no move', async () => {
    const none = await createVersionComparison(
      deps({ candles: (mint) => Promise.resolve(mint === XSTOCK ? null : (series.get(mint) ?? null)) }),
      GUARD,
    )('NVDA', since)
    expect(none).toEqual({ status: 'closed', ticker: 'NVDA', reason: 'candle_missing' })
    const hole = candles((hour) => 200 + hour).filter((entry) => entry.time !== BASE + 5 * HOUR)
    const holed = await createVersionComparison(
      deps({ candles: (mint) => Promise.resolve(mint === BACKPACK ? hole : (series.get(mint) ?? null)) }),
      GUARD,
    )('NVDA', since)
    expect(holed).toMatchObject({ status: 'closed', reason: 'candle_missing' })
  })

  it('is closed for a headline that no candle has closed after, and has nothing for a ticker with no token', async () => {
    const fresh = new Date((BASE + 9 * HOUR + 600) * 1000)
    expect(await createVersionComparison(deps(), GUARD)('NVDA', fresh)).toMatchObject({
      status: 'closed',
      reason: 'no_close_after_headline',
    })
    expect(await createVersionComparison(deps(), GUARD)('ZZZZ', since)).toBeNull()
  })
})
