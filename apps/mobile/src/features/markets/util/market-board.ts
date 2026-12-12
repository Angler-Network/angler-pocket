import type { AfterHoursItem, MarketState, TokenizedStock } from '@angler-pocket/shared'

import { isSinceClose } from '../../../lib/since-close'
import { storyHeadline } from '../../../lib/sentence-case'
import type { MarketPhase } from './market-phase'

export type BoardRow = {
  ticker: string
  company: string
  token: TokenizedStock
  /** Move of the token on Solana since the last exchange close, in percent; null when unknown. */
  movePct: number | null
  /** The move from the last close to today's opening bell (open exchange only), and the move of the latest session. */
  toOpenPct: number | null
  sessionPct: number | null
  /** Stories that came out since that close. */
  stories: number
  /** The headline of the first story that the backend ranks for the ticker; null when the feed has none. */
  leadTitle: string | null
  /** The prices from the last close to now for the sparkline, oldest first; empty when the backend sends no board. */
  series: readonly number[]
  /** A deep pool priced next to the other venues; false lists the row in the second group of Movers. */
  deepPool: boolean
  /** The depth of a pool under the deep-pool level, which the row names; null for a deep pool or an unknown level. */
  smallPoolUsd: number | null
  /** The gap of the pool price to the all-venue price, in percent, when it is big enough to note; otherwise null. */
  notedGapPct: number | null
}

/** The market state of the feed; every item carries the one of `asOf`. Null for an empty feed. */
export function feedMarket(items: readonly AfterHoursItem[]): MarketState | null {
  return items[0]?.market ?? null
}

/** Largest move first, either way; a ticker with no move goes last. Ties keep the ticker order. */
function byAbsolute(move: (row: BoardRow) => number | null) {
  return (a: BoardRow, b: BoardRow): number => {
    const left = move(a)
    const right = move(b)
    if (left === null || right === null) {
      if (left === right) return a.ticker.localeCompare(b.ticker)
      return left === null ? 1 : -1
    }
    return Math.abs(right) - Math.abs(left) || a.ticker.localeCompare(b.ticker)
  }
}

function byLiquidity(a: BoardRow, b: BoardRow): number {
  return (b.token.liquidityUsd ?? 0) - (a.token.liquidityUsd ?? 0) || a.ticker.localeCompare(b.ticker)
}

/**
 * The order of the board for the state of the exchange, the deep pools first: by the move since the close while it is
 * closed, by liquidity in the first minutes after the bell (no move to sort by yet), by today's move while it is open.
 */
export function orderBoard(rows: readonly BoardRow[], phase: MarketPhase): BoardRow[] {
  const order = {
    closed: byAbsolute((row) => row.movePct),
    'just-closed': byLiquidity,
    open: byAbsolute((row) => rowMove(row, 'open')),
  }[phase]
  return [...rows].sort((a, b) => Number(b.deepPool) - Number(a.deepPool) || order(a, b))
}

/**
 * The move a row shows while the exchange is in `phase`: today's move in the session. A stock with no story has no session
 * move (it is read from the story's bell candle), so its row shows the move since the last close.
 */
export function rowMove(row: BoardRow, phase: MarketPhase): number | null {
  return phase === 'open' ? (row.sessionPct ?? row.movePct) : row.movePct
}

/** The rows for a backend with no board: one per ticker with a price, in the order of the feed. */
export function buildBoard(items: readonly AfterHoursItem[]): BoardRow[] {
  const rows = new Map<string, BoardRow>()
  for (const item of items) {
    const row = rows.get(item.ticker)
    if (row === undefined) {
      rows.set(item.ticker, {
        ticker: item.ticker,
        company: item.company,
        token: item.token,
        movePct: item.moveSinceLastClosePct,
        toOpenPct: item.moveToOpenPct,
        sessionPct: item.moveSessionPct,
        stories: isSinceClose(item) ? 1 : 0,
        leadTitle: storyHeadline(item),
        series: [],
        // The feed has no pool depth limit to compare with, so its rows are not split into groups.
        deepPool: true,
        smallPoolUsd: null,
        notedGapPct: item.allVenues?.gapNoted === true ? item.allVenues.poolGapPct : null,
      })
    } else if (isSinceClose(item)) {
      row.stories += 1
    }
  }
  return [...rows.values()].filter((row) => row.token.priceUsd !== null)
}

export type NewsSections = {
  /** Stories since the last close, newest first. */
  recent: AfterHoursItem[]
  /** The older stories of the feed, newest first. */
  earlier: AfterHoursItem[]
}

export function buildNewsSections(items: readonly AfterHoursItem[]): NewsSections {
  const newestFirst = [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  return { recent: newestFirst.filter(isSinceClose), earlier: newestFirst.filter((item) => !isSinceClose(item)) }
}

export type FollowingList = {
  /** The stocks the user follows or holds that the feed has a price for, in board order. */
  rows: BoardRow[]
  /** Followed tickers the feed has no story for this week: they have no price yet, but can be unfollowed. */
  missing: string[]
}

export function followingList(
  rows: readonly BoardRow[],
  followed: readonly string[],
  heldMints: ReadonlySet<string>,
): FollowingList {
  const listed = rows.filter((row) => followed.includes(row.ticker) || heldMints.has(row.token.mint))
  const onBoard = new Set(rows.map((row) => row.ticker))
  return { rows: listed, missing: followed.filter((ticker) => !onBoard.has(ticker)) }
}

/** The most liquid stocks, for the empty Following list to offer. */
export function mostLiquid(rows: readonly BoardRow[], count: number): BoardRow[] {
  return [...rows].sort(byLiquidity).slice(0, count)
}
