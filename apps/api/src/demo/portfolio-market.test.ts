import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { ohlcvTimeframeSchema } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { createDemoBalanceReader } from './balances'
import { loadDataset } from './load'
import { createDemoPortfolioMarket } from './portfolio-market'
import { fixturesDir } from './schema'

const HOUR = 3600
const FETCHED_AT = Date.parse('2026-01-01T10:00:00Z') / 1000

type Files = { wallet?: object; snapshots?: object[]; ohlcv?: Record<string, object> }

function writeFixtures({ wallet, snapshots = [], ohlcv = {} }: Files = {}): string {
  const dir = mkdtempSync(join(tmpdir(), 'demo-portfolio-'))
  for (const name of ['ohlcv', 'portfolio']) mkdirSync(join(dir, name))
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ recordedAt: '2026-01-01T09:00:00Z', tokens: [] }))
  for (const [mint, series] of Object.entries(ohlcv)) {
    writeFileSync(join(dir, 'ohlcv', `${mint}.json`), JSON.stringify(series))
  }
  writeFileSync(join(dir, 'portfolio', 'snapshots.json'), JSON.stringify({ snapshots }))
  if (wallet) writeFileSync(join(dir, 'portfolio', 'wallet.json'), JSON.stringify(wallet))
  return dir
}

const series = (candles: number[][], fetchedAt = '2026-01-01T10:00:00Z') => ({ fetchedAt, candles })
const snapshot = {
  mint: 'solMint',
  symbol: 'SOL',
  name: 'Solana',
  logoUrl: null,
  priceUsd: 120,
  change24hPct: 3,
  reserveUsd: 5_000_000,
  topPoolAddress: 'pool',
}
// Four 15 minute candles that end at the fetch time: [time in s, open, high, low, close, volume].
const quarter = Array.from({ length: 4 }, (_, i) => [
  FETCHED_AT - (4 - i) * 900,
  10 + i,
  11 + i,
  9 + i,
  10.5 + i,
  100 + i,
])
const hourly = [
  [FETCHED_AT - 2 * HOUR, 8, 9, 7, 8.5, 5],
  [FETCHED_AT - HOUR, 9, 10, 8, 9.5, 6],
]
const wallet = { wallet: 'sampleWallet', balances: [{ mint: 'solMint', amount: 2 }] }
const oneToken = { wallet, snapshots: [snapshot], ohlcv: { solMint: { '24h': series(quarter), '7d': series(hourly) } } }

describe('demo portfolio market', () => {
  const data = loadDataset(writeFixtures(oneToken))
  const now = () => new Date((FETCHED_AT + 24 * HOUR) * 1000)
  const market = createDemoPortfolioMarket(data, now)

  it('returns the recorded snapshot as the live market does, and null for a mint that was not recorded', async () => {
    const snapshots = await market.snapshots(['solMint', 'other'])
    expect(snapshots.get('solMint')).toEqual(snapshot)
    expect(snapshots.get('other')).toBeNull()
  })

  it('shifts the candles so that the series ends now and keeps the recorded volume', async () => {
    const candles = await market.candles('solMint', '24h')
    expect(candles).toHaveLength(4)
    expect(candles?.at(-1)).toEqual({
      time: FETCHED_AT + 24 * HOUR - 900,
      open: 13,
      high: 14,
      low: 12,
      close: 13.5,
      volume: 103,
    })
  })

  it('reads the series of the asked timeframe and has none for a timeframe or a mint that was not recorded', async () => {
    expect(await market.candles('solMint', '7d')).toHaveLength(2)
    expect(await market.candles('solMint', '90d')).toBeNull()
    expect(await market.candles('other', '24h')).toBeNull()
  })

  it('shifts each series by its own fetch time and drops a candle that would start after now', async () => {
    const later = loadDataset(
      writeFixtures({
        ...oneToken,
        ohlcv: { solMint: { '24h': series([...quarter, [FETCHED_AT + HOUR, 1, 1, 1, 1, 1]], '2026-01-01T10:30:00Z') } },
      }),
    )
    const candles = await createDemoPortfolioMarket(later, now).candles('solMint', '24h')
    const nowSeconds = now().getTime() / 1000
    expect(candles).toHaveLength(4)
    expect(candles?.at(-1)?.time).toBe(nowSeconds - 2700)
  })
})

describe('demo balance reader', () => {
  it('serves the recorded balances for every wallet and makes no chain call', async () => {
    const reader = createDemoBalanceReader(loadDataset(writeFixtures(oneToken)))
    expect(await reader.read('sampleWallet')).toEqual(wallet.balances)
    expect(await reader.read('a random fake wallet')).toEqual(wallet.balances)
  })
})

describe('loadDataset', () => {
  it('refuses a wallet mint without a snapshot or without candles', () => {
    const ohlcv = { solMint: { '24h': series(quarter) } }
    expect(() => loadDataset(writeFixtures({ wallet, ohlcv }))).toThrow(/no snapshot/)
    expect(() => loadDataset(writeFixtures({ wallet, snapshots: [snapshot] }))).toThrow(/no candles/)
    const empty = { solMint: { '24h': series([]) } }
    expect(() => loadDataset(writeFixtures({ wallet, snapshots: [snapshot], ohlcv: empty }))).toThrow(/no candles/)
  })

  it('refuses a series key that is not a timeframe', () => {
    const ohlcv = { solMint: { '3d': series(quarter) } }
    expect(() => loadDataset(writeFixtures({ ...oneToken, ohlcv }))).toThrow()
  })
})

describe('the committed fixtures', () => {
  const data = loadDataset(fixturesDir)
  const market = createDemoPortfolioMarket(data, () => new Date())

  it('have sorted candles, none of them in the future, for every token and timeframe', async () => {
    const nowSeconds = Date.now() / 1000
    for (const mint of data.candles.keys()) {
      for (const timeframe of ohlcvTimeframeSchema.options) {
        const times = ((await market.candles(mint, timeframe)) ?? []).map((candle) => candle.time)
        expect(times, `${mint} ${timeframe} sorted`).toEqual([...times].sort((a, b) => a - b))
        expect(times.at(-1) ?? 0, `${mint} ${timeframe} in the future`).toBeLessThanOrEqual(nowSeconds)
      }
    }
  })

  it('give every wallet token a snapshot and a chart for each timeframe the live market serves', async () => {
    for (const { mint } of data.wallet?.balances ?? []) {
      expect((await market.snapshots([mint])).get(mint), mint).not.toBeNull()
      expect((await market.candles(mint, '24h'))?.length, mint).toBeGreaterThan(0)
    }
  })
})
