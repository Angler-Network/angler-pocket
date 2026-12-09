import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { createDemoDeps } from '.'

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
  const stockNews = {
    id: 2,
    title: 'About the company',
    published_at: '2026-01-01T09:30:00Z',
    entities: [{ type: 'equity', name: 'Nvidia', canonical_id: 'NVDA', role: 'primary', confidence: 0.99 }],
  }
  const stockRow = {
    ticker: 'NVDA',
    mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
    symbol: 'nvdax',
    name: 'NVIDIA xStock',
    issuer: 'x',
    logoUrl: null,
  }
  writeFileSync(
    join(dir, 'after-hours.json'),
    JSON.stringify({
      recordedAt: '2026-01-01T10:00:00Z',
      news: [stockNews],
      usListed: ['NVDA'],
      tokens: [stockRow],
      snapshots: [],
      candles: {},
    }),
  )
  writeFileSync(
    join(dir, 'ohlcv', 'solMint.json'),
    JSON.stringify({ '7d': { fetchedAt: '2026-01-01T10:00:00Z', candles } }),
  )
  return dir
}

describe('createDemoDeps', () => {
  const dir = writeFixtures()
  const now = () => new Date('2026-12-08T12:00:00Z')
  const { source, market } = createDemoDeps(40, dir, now)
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

  it('knows the tokenized stocks of the After Hours recording and serves the news about their company', async () => {
    expect(await market.tokens.byMint('Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh')).toEqual({
      mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
      symbol: 'nvdax',
      stablecoin: false,
    })
    const [item] = await source.latest('nvdax', 5)
    expect(item).toMatchObject({
      id: 2,
      coins: ['nvdax'],
      importance_score: 40,
      published_at: '2026-12-08T11:30:00.000Z',
    })
    expect(await source.latest('tslax', 5)).toEqual([])
  })
})
