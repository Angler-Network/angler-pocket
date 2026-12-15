import type { AfterHoursItem, Board, BoardEntry } from '@angler-pocket/shared'

import type { BoardRow } from './market-board'
import { orderBoard } from './market-board'
import type { MarketPhase } from '../../../after-hours/util/phase/market-phase'

/**
 * The row of a board entry. The board knows the move since the close and how many stories there are; the headline and the
 * moves of the session and to the bell come from the story that the feed ranks first for the ticker, when it has one.
 */
export function rowFromEntry(
  entry: BoardEntry,
  lead: AfterHoursItem | undefined,
  deepPoolUsd: number | null = null,
): BoardRow {
  const liquidityUsd = entry.token.liquidityUsd
  return {
    ticker: entry.ticker,
    company: entry.company,
    token: entry.token,
    movePct: entry.moveSinceLastClosePct,
    toOpenPct: lead?.moveToOpenPct ?? null,
    sessionPct: lead?.moveSessionPct ?? null,
    stories: entry.storiesSinceClose,
    leadTitle: lead?.title ?? null,
    series: entry.series,
    deepPool: entry.deepPool,
    smallPoolUsd: liquidityUsd !== null && deepPoolUsd !== null && liquidityUsd < deepPoolUsd ? liquidityUsd : null,
    notedGapPct: entry.allVenues?.gapNoted === true ? entry.allVenues.poolGapPct : null,
  }
}

/** The rows of the board in the order the backend sends them: the deep pools first, each group by the largest move. */
export function rowsFromBoard(board: Board, feed: readonly AfterHoursItem[]): BoardRow[] {
  return board.items.map((entry) =>
    rowFromEntry(
      entry,
      feed.find((item) => item.ticker === entry.ticker),
      board.deepPoolUsd,
    ),
  )
}

/**
 * The order of the Movers list. The board arrives sorted by the move since the close, which is the order of a closed
 * exchange; the other states, and rows built from the feed, are ordered here.
 */
export function orderMovers(rows: readonly BoardRow[], phase: MarketPhase, fromBoard: boolean): BoardRow[] {
  return fromBoard && phase === 'closed' ? [...rows] : orderBoard(rows, phase)
}
