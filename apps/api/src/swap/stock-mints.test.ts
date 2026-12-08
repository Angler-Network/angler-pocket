import { describe, expect, it, vi } from 'vitest'

import type { TickerMap } from '../ticker-map/build'
import { stockMintsOf } from './stock-mints'

const row = (ticker: string, mint: string) => ({
  ticker,
  mint,
  symbol: `${ticker}x`,
  name: ticker,
  issuer: 'xstocks-ecosystem',
  logoUrl: null,
})

function mapOf(...rows: ReturnType<typeof row>[]): TickerMap {
  const byTicker = new Map<string, ReturnType<typeof row>[]>()
  for (const entry of rows) byTicker.set(entry.ticker, [...(byTicker.get(entry.ticker) ?? []), entry])
  return {
    byTicker,
    ambiguous: [],
    stats: { coins: 0, mappedCleanly: 0, ambiguous: 0, noSolanaMint: 0, tickers: 0, tickersWithSeveralTokens: 0 },
    builtAt: new Date(0),
  }
}

describe('stock mints', () => {
  it('knows every token of every ticker of the map, and nothing else', async () => {
    const map = mapOf(row('NVDA', 'MintA'), row('NVDA', 'MintB'), row('AAPL', 'MintC'))
    const stocks = stockMintsOf({ get: () => Promise.resolve(map) })
    expect(await stocks.has('MintA')).toBe(true)
    expect(await stocks.has('MintB')).toBe(true)
    expect(await stocks.has('MintC')).toBe(true)
    expect(await stocks.has('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')).toBe(false)
  })

  it('follows the map when it is rebuilt', async () => {
    const maps = [mapOf(row('NVDA', 'MintA')), mapOf(row('AAPL', 'MintC'))]
    const get = vi.fn(() => Promise.resolve(maps.shift() ?? mapOf()))
    const stocks = stockMintsOf({ get })
    expect(await stocks.has('MintA')).toBe(true)
    expect(await stocks.has('MintA')).toBe(false)
  })
})
