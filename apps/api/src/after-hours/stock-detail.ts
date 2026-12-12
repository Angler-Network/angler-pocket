import type { AfterHoursFeed, Board, Stock } from '@angler-pocket/shared'

import { COINGECKO_ATTRIBUTION } from '../discovery/attribution'
import { tickerKey } from '../ticker-map/rules'

/**
 * One stock of the board with its stories since the last close, from the board and the feed that the other routes serve:
 * no read of its own. Null when the ticker is not on the board (unknown, or without a reliable price).
 */
export function createStockDetail(board: () => Promise<Board>, feed: () => Promise<AfterHoursFeed>) {
  return async (ticker: string): Promise<Stock | null> => {
    const { items, market, asOf } = await board()
    const stock = items.find((entry) => tickerKey(entry.ticker) === tickerKey(ticker))
    if (stock === undefined) return null
    const since = Date.parse(market.lastCloseAt)
    const stories = (await feed()).items.filter(
      (item) => tickerKey(item.ticker) === tickerKey(ticker) && Date.parse(item.publishedAt) >= since,
    )
    return { stock, stories, market, asOf, source: COINGECKO_ATTRIBUTION }
  }
}
