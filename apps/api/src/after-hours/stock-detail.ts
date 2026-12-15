import type { AfterHoursFeed, Board, Stock } from '@angler-pocket/shared'

import type { NextOpenService } from './next-open'
import { COINGECKO_ATTRIBUTION } from '../discovery/attribution'
import { tickerKey } from '../ticker-map/rules'
import { boardEntryOf } from './board/board-order'

/**
 * One stock of the board with its stories since the last close, from the board and the feed that the other routes serve:
 * no read of its own. Null when the ticker is not on the board (unknown, or without a reliable price).
 */
export function createStockDetail(
  board: () => Promise<Board>,
  feed: () => Promise<AfterHoursFeed>,
  nextOpen: NextOpenService,
) {
  return async (ticker: string): Promise<Stock | null> => {
    const current = await board()
    const { market, asOf } = current
    const stock = boardEntryOf(current, ticker)
    if (stock === undefined) return null
    const since = Date.parse(market.lastCloseAt)
    const stories = (await feed()).items.filter(
      (item) => tickerKey(item.ticker) === tickerKey(ticker) && Date.parse(item.publishedAt) >= since,
    )
    const estimate = await nextOpen(ticker)
    if (estimate === null) return null
    const { status, estimate: gap, inputs, lastOpen, trackRecord } = estimate
    return {
      stock,
      stories,
      market,
      asOf,
      nextOpen: { status, estimate: gap, inputs, lastOpen, trackRecord },
      source: COINGECKO_ATTRIBUTION,
    }
  }
}
