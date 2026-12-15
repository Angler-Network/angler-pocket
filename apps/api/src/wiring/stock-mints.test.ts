import { describe, expect, it } from 'vitest'

import { createLiveSources } from './live-sources'
import { jsonResponse, testConfig } from '../../test-support/helpers'
import type { TickerMap } from '../ticker-map/build'
import { TOKENIZED_STOCK_CATEGORIES } from '../ticker-map/rules'
import type { Fetch } from '../core/upstream'
import { stockMintsOf } from '../stock-guard/stock-mints'
import { createStockMints } from './stock-mints'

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
})

describe('stock mints in live mode', () => {
  it('use the ticker map of the other features, so a swap costs no read of the categories of its own', async () => {
    let categoryReads = 0
    const fetchImpl: Fetch = (input) => {
      const url = new URL(input instanceof Request ? input.url : input)
      if (url.pathname.endsWith('/coins/markets')) categoryReads += 1
      return Promise.resolve(jsonResponse([]))
    }
    const sources = createLiveSources(testConfig, fetchImpl)
    await sources.tickerMap.get()
    await createStockMints(sources).has('MintA')
    expect(categoryReads).toBe(TOKENIZED_STOCK_CATEGORIES.length)
  })
})
