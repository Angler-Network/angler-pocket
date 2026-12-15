import type { AfterHoursFeed, AfterHoursItem, Board, BoardEntry, MarketState } from '@angler-pocket/shared'

import { isSinceClose } from '../../../lib/market/since-close'
import type { AfterHoursRow } from './after-hours-row'

type RowSources = {
  /** The stories: the followed rows link to the newest one. Absent when it could not be loaded. */
  feed: AfterHoursFeed | undefined
  /** Every stock with a reliable price, in the order of Movers. Absent when it could not be loaded. */
  board: Board | undefined
  followed: ReadonlySet<string>
  heldMints: ReadonlySet<string>
  limit: number
}

function newestStoryByTicker(items: readonly AfterHoursItem[]): Map<string, AfterHoursItem> {
  const newest = new Map<string, AfterHoursItem>()
  const newestFirst = [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  for (const item of newestFirst) if (!newest.has(item.ticker)) newest.set(item.ticker, item)
  return newest
}

function rowOfStory(item: AfterHoursItem, followed: boolean): AfterHoursRow {
  return {
    id: item.id,
    ticker: item.ticker,
    moveSinceLastClosePct: item.moveSinceLastClosePct,
    moveSessionPct: item.moveSessionPct,
    priceUsd: item.token.priceUsd,
    followed,
    nextOpenGapPct: null,
    closeAt: item.market.lastCloseAt,
    market: item.market satisfies MarketState,
  }
}

function rowOfEntry(entry: BoardEntry, market: MarketState, story: AfterHoursItem | undefined, followed: boolean) {
  return {
    id: story?.id ?? null,
    ticker: entry.ticker,
    moveSinceLastClosePct: entry.moveSinceLastClosePct,
    moveSessionPct: story?.moveSessionPct ?? null,
    priceUsd: entry.token.priceUsd,
    followed,
    nextOpenGapPct: null,
    closeAt: market.lastCloseAt,
    market,
  } satisfies AfterHoursRow
}

/** The biggest moves since the close among the stories, for a backend that sent no board. */
function feedMovers(items: readonly AfterHoursItem[]): AfterHoursRow[] {
  return items
    .filter((item) => isSinceClose(item) && item.moveSinceLastClosePct !== null)
    .sort((a, b) => Math.abs(b.moveSinceLastClosePct ?? 0) - Math.abs(a.moveSinceLastClosePct ?? 0))
    .map((item) => rowOfStory(item, false))
}

/**
 * The rows of the After Hours widget: first the stocks the user follows or holds (those with a story first, newest story
 * first), then, while there is room, the first rows of Movers in its order (deep pools first). A stock with no reliable
 * price is on neither list and has no row.
 */
export function toAfterHoursRows({ board, feed, followed, heldMints, limit }: RowSources): AfterHoursRow[] {
  const stories = newestStoryByTicker(feed?.items ?? [])
  const isMine = (ticker: string, mint: string) => followed.has(ticker) || heldMints.has(mint)
  const entries = board?.items ?? []
  const market = board?.market

  const mine = [
    ...[...stories.values()]
      .filter((item) => isMine(item.ticker, item.token.mint))
      .map((item) => rowOfStory(item, true)),
    ...(market === undefined
      ? []
      : entries
          .filter((entry) => isMine(entry.ticker, entry.token.mint) && !stories.has(entry.ticker))
          .map((entry) => rowOfEntry(entry, market, undefined, true))),
  ]
  const movers =
    market === undefined
      ? feedMovers(feed?.items ?? [])
      : entries.map((entry) => rowOfEntry(entry, market, stories.get(entry.ticker), false))

  const rows = new Map<string, AfterHoursRow>()
  for (const row of [...mine, ...movers]) {
    if (rows.size === limit) break
    if (!rows.has(row.ticker)) rows.set(row.ticker, row)
  }
  return [...rows.values()]
}

/** What the rows of the widget are, in its footer: "Following", "Top movers", or both when they are mixed. */
export function afterHoursRowsLabel(rows: readonly Pick<AfterHoursRow, 'followed'>[]): string {
  const following = rows.some((row) => row.followed)
  const movers = rows.some((row) => !row.followed)
  // Short, so it fits beside the attribution and the time in the 12 sp footer of a 4-column widget.
  if (following && movers) return 'Following + movers'
  return following ? 'Following' : 'Top movers'
}
