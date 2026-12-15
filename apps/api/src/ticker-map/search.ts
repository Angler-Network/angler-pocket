import { tickerKey } from '@angler-pocket/shared'
import type { TickerMapRow } from './build'
import { companyOf } from './rules'

type StockMatch = { ticker: string; company: string; logoUrl: string | null }

// The lower the rank, the better the match.
const RANK = { ticker: 0, tickerPrefix: 1, companyPrefix: 2, wordPrefix: 3, companyPart: 4 } as const

function rankOf(ticker: string, company: string, query: string): number | null {
  const name = company.toLowerCase()
  const queryKey = tickerKey(query)
  // A query of only separators ("." or "-") has no ticker key and must not match every ticker as a prefix.
  if (queryKey !== '') {
    if (tickerKey(ticker) === queryKey) return RANK.ticker
    if (tickerKey(ticker).startsWith(queryKey)) return RANK.tickerPrefix
  }
  if (name.startsWith(query)) return RANK.companyPrefix
  if (name.split(/[\s.,&()-]+/).some((word) => word.startsWith(query))) return RANK.wordPrefix
  return name.includes(query) ? RANK.companyPart : null
}

/**
 * The stocks of the map whose ticker or company name matches `query`, one for each ticker: the ticker itself first, then
 * the tickers that start with it, then the companies whose name starts with it, a word of it, or has it inside.
 */
export function searchStocks(rows: readonly TickerMapRow[], query: string, limit: number): StockMatch[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return []
  const byTicker = new Map<string, StockMatch>()
  for (const row of rows) {
    const key = tickerKey(row.ticker)
    const known = byTicker.get(key)
    if (known === undefined)
      byTicker.set(key, { ticker: row.ticker, company: companyOf(row.name), logoUrl: row.logoUrl })
    else if (known.logoUrl === null) known.logoUrl = row.logoUrl
  }
  return [...byTicker.values()]
    .flatMap((stock) => {
      const rank = rankOf(stock.ticker, stock.company, needle)
      return rank === null ? [] : [{ stock, rank }]
    })
    .sort((a, b) => a.rank - b.rank || a.stock.ticker.localeCompare(b.stock.ticker))
    .slice(0, limit)
    .map(({ stock }) => stock)
}
