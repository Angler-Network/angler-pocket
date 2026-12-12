import type { AfterHoursItem, BoardEntry, MarketState } from '@angler-pocket/shared'

/**
 * What the stock screen and the swap need to know of a stock. A story of the feed has all of it, and so has a board
 * entry: a stock with no story opens the same screen, without the story.
 */
export type StockSubject = Pick<
  AfterHoursItem,
  'allVenues' | 'company' | 'market' | 'moveSinceLastClosePct' | 'priceAtLastCloseUsd' | 'ticker' | 'token'
>

/** The part of a subject that a trade reads. */
export type TradeStock = Pick<StockSubject, 'company' | 'market' | 'ticker' | 'token'>

export function subjectFromEntry(entry: BoardEntry, market: MarketState): StockSubject {
  return {
    allVenues: entry.allVenues,
    company: entry.company,
    market,
    moveSinceLastClosePct: entry.moveSinceLastClosePct,
    priceAtLastCloseUsd: entry.priceAtLastCloseUsd,
    ticker: entry.ticker,
    token: entry.token,
  }
}
