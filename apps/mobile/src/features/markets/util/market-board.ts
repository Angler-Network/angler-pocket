import type { AfterHoursItem, MarketState, TokenizedStock } from '@angler-pocket/shared'

export type BoardRow = {
  ticker: string
  company: string
  token: TokenizedStock
  /** Move of the token on Solana since the last exchange close, in percent; null when unknown. */
  movePct: number | null
  /** Stories that came out since that close. */
  stories: number
  /** The story the row opens: the first one the backend ranks for the ticker. */
  leadId: string
}

/** The market state of the feed; every item carries the one of `asOf`. Null for an empty feed. */
export function feedMarket(items: readonly AfterHoursItem[]): MarketState | null {
  return items[0]?.market ?? null
}

function sinceClose(item: AfterHoursItem): boolean {
  return Date.parse(item.publishedAt) >= Date.parse(item.market.lastCloseAt)
}

/** Largest move first, either way; a ticker with no move goes last. Ties keep the ticker order. */
function byAbsoluteMove(a: BoardRow, b: BoardRow): number {
  if (a.movePct === null || b.movePct === null) {
    if (a.movePct === b.movePct) return a.ticker.localeCompare(b.ticker)
    return a.movePct === null ? 1 : -1
  }
  return Math.abs(b.movePct) - Math.abs(a.movePct) || a.ticker.localeCompare(b.ticker)
}

/** One row per ticker with a price, the biggest movers first. A ticker the feed cannot price is not on the board. */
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
        stories: sinceClose(item) ? 1 : 0,
        leadId: item.id,
      })
    } else if (sinceClose(item)) {
      row.stories += 1
    }
  }
  return [...rows.values()].filter((row) => row.token.priceUsd !== null).sort(byAbsoluteMove)
}

export type NewsSections = {
  /** Stories since the last close, newest first. */
  recent: AfterHoursItem[]
  /** The older stories of the feed, newest first. */
  earlier: AfterHoursItem[]
}

export function buildNewsSections(items: readonly AfterHoursItem[]): NewsSections {
  const newestFirst = [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  return { recent: newestFirst.filter(sinceClose), earlier: newestFirst.filter((item) => !sinceClose(item)) }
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
  return [...rows]
    .sort((a, b) => (b.token.liquidityUsd ?? 0) - (a.token.liquidityUsd ?? 0) || a.ticker.localeCompare(b.ticker))
    .slice(0, count)
}
