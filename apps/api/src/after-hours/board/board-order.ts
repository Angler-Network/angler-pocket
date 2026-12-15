import type { AllVenues, Board, BoardEntry } from '@angler-pocket/shared'

import { tickerKey } from '../../ticker-map/rules'

type Rankable = {
  moveSinceLastClosePct: number
  token: { liquidityUsd: number | null }
  allVenues: AllVenues | null
}

/** A pool deep enough to trade without moving the price much, and priced next to the other venues of the stock. */
export function isDeepPool(entry: Omit<Rankable, 'moveSinceLastClosePct'>, deepPoolUsd: number): boolean {
  return (entry.token.liquidityUsd ?? 0) >= deepPoolUsd && entry.allVenues?.gapNoted !== true
}

/**
 * The order of the board: the deep pools first, then the rest, each group by the largest move since the close (either
 * way), a tie by the deeper pool. A small pool can move 6% on one trade, so it must not lead the list.
 */
export function rankBoard<T extends Rankable & { deepPool: boolean }>(entries: readonly T[]): T[] {
  return [...entries].sort(
    (a, b) =>
      Number(b.deepPool) - Number(a.deepPool) ||
      Math.abs(b.moveSinceLastClosePct) - Math.abs(a.moveSinceLastClosePct) ||
      (b.token.liquidityUsd ?? 0) - (a.token.liquidityUsd ?? 0),
  )
}

/** The entry of the board for a ticker, however the caller spells it (`BF-B` or `BF.B`); undefined when it is not listed. */
export function boardEntryOf({ items }: Pick<Board, 'items'>, ticker: string): BoardEntry | undefined {
  const key = tickerKey(ticker)
  return items.find((entry) => tickerKey(entry.ticker) === key)
}
