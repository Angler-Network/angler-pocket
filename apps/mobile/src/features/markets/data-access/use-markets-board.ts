import type { MarketState } from '@angler-pocket/shared'
import { useMemo } from 'react'

import { FOLLOW_SUGGESTIONS, JUST_CLOSED_MS, MARKET_CLOCK_MS } from '@/config'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useAsOfLabel } from '@/features/after-hours/data-access/use-as-of-label'
import { useFollowing } from '@/features/alerts/data-access/use-following'
import { useBoard } from '@/features/after-hours/data-access/use-board'
import { orderMovers, rowsFromBoard } from '@/features/markets/util/board/board-rows'
import {
  buildBoard,
  buildNewsSections,
  feedMarket,
  followingList,
  mostLiquid,
} from '@/features/markets/util/board/market-board'
import { useRefreshAtBell } from '@/features/markets/data-access/use-refresh-at-bell'
import { type MarketHeaderText, marketHeaderText } from '@/features/after-hours/util/phase/market-clock'
import { countLine, marketPhase, moversLabel, phaseNote } from '@/features/after-hours/util/phase/market-phase'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'
import { useNow } from '@/platform/shell/use-now'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { formatTimeAgo } from '@/lib/format/time-ago'

const NO_STATE: MarketHeaderText = { isOpen: null, title: 'Markets', label: 'No stock news right now' }
const NO_ANSWER: MarketHeaderText = { isOpen: null, title: 'Markets', label: 'Could not load the market' }

/** The header text; null while the first answer is on its way. An empty feed has no market state to name. */
function headerClock(market: MarketState | null, loaded: boolean, failed: boolean, clockMs: number) {
  if (market !== null) return marketHeaderText(market, clockMs)
  if (loaded) return NO_STATE
  return failed ? NO_ANSWER : null
}

/**
 * Everything the Markets screen shows: the rows from the board of every tokenized stock, the stories from the After Hours
 * feed. A backend with no board gives the rows from the feed, grouped by ticker. Recorded data (demo mode) is of the
 * time of the recording, so its clock stands at that time: the header then says what the recording said, not that the
 * exchange has opened since.
 */
export function useMarketsBoard() {
  const feed = useAfterHours()
  const board = useBoard()
  const { followed, toggle } = useFollowing()
  const { address } = useActiveWallet()
  const holdings = usePortfolio(address).data?.holdings
  const now = useNow(MARKET_CLOCK_MS)

  const items = feed.data?.items
  const boardData = board.data
  const market = boardData?.market ?? (board.unsupported && items !== undefined ? feedMarket(items) : null)
  const asOf = boardData?.asOf ?? feed.data?.asOf
  const asOfLabel = useAsOfLabel(asOf)
  const clockMs = asOfLabel !== null && asOf !== undefined ? Date.parse(asOf) : now

  // An empty feed names no market state; nothing is listed then, so the phase only picks an order.
  const phase = market === null ? 'closed' : marketPhase(market, clockMs, JUST_CLOSED_MS)
  const rows = useMemo(() => {
    if (boardData !== undefined) return orderMovers(rowsFromBoard(boardData, items ?? []), phase, true)
    return board.unsupported ? orderMovers(buildBoard(items ?? []), phase, false) : []
  }, [board.unsupported, boardData, items, phase])
  const news = useMemo(() => buildNewsSections(items ?? []), [items])
  const heldMints = useMemo(() => new Set((holdings ?? []).map((holding) => holding.mint)), [holdings])
  const following = useMemo(() => followingList(rows, followed, heldMints), [rows, followed, heldMints])
  const suggestions = useMemo(() => mostLiquid(rows, FOLLOW_SUGGESTIONS), [rows])

  const loaded = boardData !== undefined || (board.unsupported && items !== undefined)
  // Before the rows are there only their own failure matters; after, a failed feed shows too, since News reads it.
  const boardFailure = board.unsupported ? feed.error : board.error
  const failure = loaded ? (boardFailure ?? feed.error) : boardFailure
  useRefreshAtBell(market, asOfLabel === null, feed.dataUpdatedAt)
  const clock = headerClock(market, loaded, !loaded && boardFailure !== null, clockMs)

  return {
    loaded,
    error: failure?.error ?? null,
    newsLoaded: items !== undefined,
    isRefreshing: feed.isRefetching || board.isRefreshing,
    refresh: () => {
      board.refetch()
      void feed.refetch()
    },
    asOfLabel,
    // The saved board shows at once while the new one is on its way; recorded data names its own time instead.
    updatedLine:
      board.fromCache && asOfLabel === null && boardData !== undefined
        ? `Updated ${formatTimeAgo(boardData.asOf, now)}`
        : null,
    clock,
    phase,
    phaseNote: market === null ? null : phaseNote(phase, market, clockMs, asOfLabel !== null),
    moversLabel: market === null ? null : moversLabel(phase, market),
    countLine: countLine(phase, rows),
    board: rows,
    news,
    following,
    suggestions,
    followed,
    toggleFollow: (ticker: string) => void toggle(ticker),
    now,
  }
}
