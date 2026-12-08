import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { createDemoBalanceReader } from './balances'
import { loadDataset } from './load'
import { createDemoPortfolioMarket } from './portfolio-market'

const HOUR = 3_600_000
const RECORDED_AT = Date.parse('2026-01-01T10:00:00Z')
const WALLET = 'sampleWallet'

function writeFixtures(): string {
  const dir = mkdtempSync(join(tmpdir(), 'demo-portfolio-'))
  for (const name of ['ohlcv', 'portfolio']) mkdirSync(join(dir, name))
  // Four 30 minute candles that end at the recording time, and two 4 hour candles.
  const half = Array.from({ length: 4 }, (_, i) => [
    RECORDED_AT - (4 - i) * 0.5 * HOUR,
    10 + i,
    11 + i,
    9 + i,
    10.5 + i,
  ])
  const fourHour = [
    [RECORDED_AT - 8 * HOUR, 8, 9, 7, 8.5],
    [RECORDED_AT - 4 * HOUR, 9, 10, 8, 9.5],
  ]
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ recordedAt: '2026-01-01T10:00:00Z', tokens: [] }))
  writeFileSync(join(dir, 'ohlcv', 'solMint.json'), JSON.stringify({ '1': half, '7': fourHour }))
  writeFileSync(
    join(dir, 'portfolio', 'wallet.json'),
    JSON.stringify({ wallet: WALLET, balances: [{ mint: 'solMint', amount: 2 }] }),
  )
  const snapshot = { mint: 'solMint', symbol: 'SOL', name: 'Solana', logoUrl: null, priceUsd: 120, change24hPct: 3 }
  writeFileSync(join(dir, 'portfolio', 'snapshots.json'), JSON.stringify({ snapshots: [snapshot] }))
  return dir
}

describe('demo portfolio market', () => {
  const data = loadDataset(writeFixtures())
  const now = () => new Date(RECORDED_AT + 24 * HOUR)
  const market = createDemoPortfolioMarket(data, now)

  it('returns the recorded snapshot, and null for a mint that was not recorded', async () => {
    const snapshots = await market.snapshots(['solMint', 'other'])
    expect(snapshots.get('solMint')).toMatchObject({ symbol: 'SOL', priceUsd: 120, reserveUsd: null })
    expect(snapshots.get('other')).toBeNull()
  })

  it('shifts the candles so that the series ends at the current time, with no volume', async () => {
    const candles = await market.candles('solMint', '24h')
    expect(candles).toHaveLength(4)
    expect(candles?.at(-1)).toEqual({
      time: (RECORDED_AT + 24 * HOUR - 0.5 * HOUR) / 1000,
      open: 13,
      high: 14,
      low: 12,
      close: 13.5,
      volume: 0,
    })
  })

  it('keeps the last candles of the 1h timeframe and reads a coarser series for a longer one', async () => {
    expect(await market.candles('solMint', '1h')).toHaveLength(2)
    expect(await market.candles('solMint', '7d')).toHaveLength(2)
  })

  it('has no candles for a mint or a timeframe that was not recorded', async () => {
    expect(await market.candles('other', '24h')).toBeNull()
    expect(await market.candles('solMint', '90d')).toBeNull()
  })
})

describe('demo balance reader', () => {
  const data = loadDataset(writeFixtures())
  const chain = { read: () => Promise.resolve([{ mint: 'chainMint', amount: 1 }]) }
  const reader = createDemoBalanceReader(data, chain)

  it('serves the recorded balances for the sample wallet and reads any other wallet from the chain', async () => {
    expect(await reader.read(WALLET)).toEqual([{ mint: 'solMint', amount: 2 }])
    expect(await reader.read('someone')).toEqual([{ mint: 'chainMint', amount: 1 }])
  })
})
