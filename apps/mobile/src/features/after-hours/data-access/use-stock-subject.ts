import type { AfterHoursItem } from '@angler-pocket/shared'

import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { type StockSubject, subjectFromEntry } from '@/features/after-hours/util/stock-subject'
import type { ApiError } from '@/features/api/data-access/api-client'
import { useBoard } from '@/features/markets/data-access/use-board'

type StockLookup =
  | { status: 'loading' }
  | { status: 'failed'; error: ApiError }
  /** Neither the board nor the feed has a reliable price for the ticker. */
  | { status: 'unpriced' }
  | {
      status: 'ready'
      subject: StockSubject
      /** The story that the feed ranks first for the stock, if it has one; the stock screen opens without it otherwise. */
      story: AfterHoursItem | null
      related: AfterHoursItem[]
      /** True once the feed has answered, so "no story" is a fact and not a story still on its way. */
      feedLoaded: boolean
      /** The moment the price and the liquidity are for; undefined only while neither board nor feed has answered. */
      asOf: string | undefined
      isRefetching: boolean
    }

/** One stock by its ticker, from the board; a backend with no board gives it from the stories of the feed. */
export function useStockSubject(ticker: string | undefined): StockLookup & { refetch: () => void } {
  const board = useBoard()
  const feed = useAfterHours()
  const stories = feed.data?.items.filter((item) => item.ticker === ticker) ?? []
  const entry = board.data?.items.find((candidate) => candidate.ticker === ticker)
  // A saved board is old: it fills the list at once, but the stock and trade screens wait for the live one, because they
  // show the price a trade is judged against and pick the chart range from the market state.
  const liveEntry = board.fromCache ? undefined : entry
  const subject =
    board.data !== undefined && liveEntry !== undefined
      ? subjectFromEntry(liveEntry, board.data.market)
      : (stories[0] ?? null)
  const refetch = () => {
    board.refetch()
    void feed.refetch()
  }

  if (subject !== null) {
    return {
      status: 'ready',
      subject,
      story: stories[0] ?? null,
      related: stories.slice(1),
      feedLoaded: feed.data !== undefined,
      asOf: board.data?.asOf ?? feed.data?.asOf,
      isRefetching: board.isRefreshing || feed.isRefetching,
      refetch,
    }
  }
  if (board.fromCache) {
    return board.error === null
      ? { status: 'loading', refetch }
      : { status: 'failed', error: board.error.error, refetch }
  }
  if (board.data !== undefined) return { status: 'unpriced', refetch }
  if (board.unsupported) {
    if (feed.data !== undefined) return { status: 'unpriced', refetch }
    return feed.error === null ? { status: 'loading', refetch } : { status: 'failed', error: feed.error.error, refetch }
  }
  return board.error === null ? { status: 'loading', refetch } : { status: 'failed', error: board.error.error, refetch }
}
