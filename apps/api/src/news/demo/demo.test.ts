import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { createDemoDeps } from '.'

const HOUR = 3_600_000

function writeFixtures(): string {
  const dir = mkdtempSync(join(tmpdir(), 'demo-'))
  mkdirSync(join(dir, 'angler'))
  mkdirSync(join(dir, 'coingecko'))
  const tokens = [
    { symbol: 'SOL', name: 'Solana', mint: null, stablecoin: false },
    { symbol: 'USDC', name: 'USDC', mint: 'usdcMint', stablecoin: true },
  ]
  const item = { id: 1, title: 't', importance_score: 10, coins: ['SOL'], published_at: '2026-01-01T09:00:00Z' }
  const t0 = Date.parse('2026-01-01T08:00:00Z')
  const candles = [
    [t0, 100, 100, 100, 100],
    [t0 + 4 * HOUR, 120, 120, 120, 130],
  ]
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ recordedAt: '2026-01-01T10:00:00Z', tokens }))
  writeFileSync(join(dir, 'angler', 'SOL.json'), JSON.stringify({ items: [item] }))
  writeFileSync(join(dir, 'coingecko', 'SOL.json'), JSON.stringify({ candles }))
  return dir
}

describe('createDemoDeps', () => {
  const now = () => new Date('2026-12-08T12:00:00Z')
  const { source, market } = createDemoDeps(writeFixtures(), now)

  it('shifts publication times so that an item keeps its age relative to now', async () => {
    const [item] = await source.latest('SOL', 5)
    expect(item?.published_at).toBe('2026-12-08T11:00:00.000Z')
    expect(await source.latest('JUP', 5)).toEqual([])
  })

  it('looks up the recorded price at the unshifted time', async () => {
    const sol = { symbol: 'SOL', mint: null, stablecoin: false }
    expect(await market.prices.priceAt(sol, new Date('2026-12-08T11:00:00Z'))).toBe(100)
    expect(await market.prices.priceNow(sol)).toBe(130)
    expect(await market.prices.priceAt(sol, new Date('2026-12-08T05:00:00Z'))).toBeNull()
  })

  it('knows the stablecoins that were recorded', async () => {
    expect(await market.tokens.byMint('usdcMint')).toMatchObject({ symbol: 'USDC', stablecoin: true })
  })
})
