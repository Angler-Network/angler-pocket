import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { createDemoDeps, recordedStablecoinMints } from '.'

const HOUR = 3600

function writeFixtures(): string {
  const dir = mkdtempSync(join(tmpdir(), 'demo-'))
  mkdirSync(join(dir, 'angler'))
  mkdirSync(join(dir, 'ohlcv'))
  const tokens = [
    { symbol: 'SOL', name: 'Solana', mint: 'solMint', stablecoin: false },
    { symbol: 'USDC', name: 'USDC', mint: 'usdcMint', stablecoin: true },
  ]
  const item = { id: 1, title: 't', importance_score: 10, coins: ['SOL'], published_at: '2026-01-01T09:00:00Z' }
  const t0 = Date.parse('2026-01-01T08:00:00Z') / 1000
  const candles = [
    [t0, 100, 100, 100, 100, 1],
    [t0 + HOUR, 110, 131, 109, 130, 1],
  ]
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ recordedAt: '2026-01-01T10:00:00Z', tokens }))
  writeFileSync(join(dir, 'angler', 'SOL.json'), JSON.stringify({ items: [item] }))
  writeFileSync(
    join(dir, 'ohlcv', 'solMint.json'),
    JSON.stringify({ '7d': { fetchedAt: '2026-01-01T10:00:00Z', candles } }),
  )
  return dir
}

describe('createDemoDeps', () => {
  const dir = writeFixtures()
  const now = () => new Date('2026-12-08T12:00:00Z')
  const { source, market } = createDemoDeps(dir, now)
  const sol = { mint: 'solMint', symbol: 'SOL', stablecoin: false }

  it('shifts publication times so that an item keeps its age relative to now', async () => {
    const [item] = await source.latest('SOL', 5)
    expect(item?.published_at).toBe('2026-12-08T11:00:00.000Z')
    expect(await source.latest('JUP', 5)).toEqual([])
  })

  it('prices an item from the hourly candles, shifted like the news', async () => {
    const series = await market.prices.series(sol)
    expect(series?.priceAt(new Date('2026-12-08T11:00:00Z'))).toBe(110)
    expect(series?.priceNow).toBe(130)
    expect(series?.priceAt(new Date('2026-12-08T05:00:00Z'))).toBeNull()
  })

  it('has no series for a token that was not recorded', async () => {
    expect(await market.prices.series({ mint: 'usdcMint', symbol: 'USDC', stablecoin: true })).toBeNull()
  })

  it('knows the tokens and the stablecoins that were recorded', async () => {
    expect(await market.tokens.byMint('usdcMint')).toEqual({ mint: 'usdcMint', symbol: 'USDC', stablecoin: true })
    expect(await market.tokens.byMint('other')).toBeNull()
    expect(recordedStablecoinMints(dir)).toEqual(new Set(['usdcMint']))
  })
})
