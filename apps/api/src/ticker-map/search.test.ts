import { describe, expect, it } from 'vitest'

import type { TickerMapRow } from './build'
import { searchStocks } from './search'

const row = (ticker: string, name: string, logoUrl: string | null = null): TickerMapRow => ({
  ticker,
  mint: `mint-${ticker}-${name}`,
  symbol: `${ticker}x`,
  name,
  issuer: 'xstocks-ecosystem',
  logoUrl,
})

const rows = [
  row('AAPL', 'Apple xStock'),
  row('AAPL', 'Apple (Ondo Tokenized Stock)', 'https://logo.test/aapl.png'),
  row('TSLA', 'Tesla xStock'),
  row('APP', 'AppLovin xStock'),
  row('BRK.B', 'Berkshire Hathaway xStock'),
  row('PLTR', 'Palantir xStock'),
  row('AP', 'Air Products xStock'),
]

const tickers = (query: string, limit = 20) => searchStocks(rows, query, limit).map((stock) => stock.ticker)

describe('the search over the stocks', () => {
  it('puts the ticker first, then the tickers that start with it, then the company names', () => {
    expect(tickers('ap')).toEqual(['AP', 'APP', 'AAPL'])
    expect(tickers('app')).toEqual(['APP', 'AAPL'])
  })

  it('finds a company by any word of its name, and a share class however it is written', () => {
    expect(tickers('hathaway')).toEqual(['BRK.B'])
    expect(tickers('brkb')).toEqual(['BRK.B'])
    expect(tickers('BRK-B')).toEqual(['BRK.B'])
  })

  it('returns one stock for a ticker with several tokens, with the logo of any of them', () => {
    expect(searchStocks(rows, 'aapl', 20)).toEqual([
      { ticker: 'AAPL', company: 'Apple', logoUrl: 'https://logo.test/aapl.png' },
    ])
  })

  it('stops at the limit and finds nothing for an empty query', () => {
    expect(tickers('a', 2)).toHaveLength(2)
    expect(tickers('  ')).toEqual([])
  })

  it('does not match every ticker for a query of only separators', () => {
    expect(tickers('.')).toEqual([])
    expect(tickers('-')).toEqual([])
  })
})
