import type { MarketState } from '@angler-pocket/shared'

import { formatSinceCloseLabel } from './news-line'

const MINUTE_MS = 60_000

/** What the exchange is doing: its session, the minutes after the bell with no moves yet, or its closed hours. */
export type MarketPhase = 'open' | 'just-closed' | 'closed'

export function marketPhase(market: MarketState, nowMs: number, justClosedMs: number): MarketPhase {
  if (market.isOpen) return 'open'
  return nowMs - Date.parse(market.lastCloseAt) < justClosedMs ? 'just-closed' : 'closed'
}

/**
 * Whether the exchange trades at `nowMs`, for a state that was computed earlier: an open session ends at its close, and a
 * closed exchange opens at its next open, until the close after it.
 */
export function isMarketOpenAt(market: MarketState, nowMs: number): boolean {
  if (market.isOpen) return nowMs < Date.parse(market.nextCloseAt)
  return nowMs >= Date.parse(market.nextOpenAt) && nowMs < Date.parse(market.nextCloseAt)
}

function formatMinutes(ms: number): string {
  const minutes = Math.floor(ms / MINUTE_MS)
  if (minutes < 1) return 'less than a minute'
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
}

/** The one line under the header that says why the list looks as it does; null when the list needs no excuse. */
export function phaseNote(phase: MarketPhase, market: MarketState, nowMs: number): string | null {
  if (phase === 'open') {
    return 'At the close this screen switches to live after-hours prices. Follow a stock to get the alert.'
  }
  if (phase === 'just-closed') {
    return `The bell rang ${formatMinutes(nowMs - Date.parse(market.lastCloseAt))} ago. Moves show here as they happen.`
  }
  return null
}

/** What the order of the Movers list is, above it; the open state names its own sections. */
export function moversLabel(phase: MarketPhase, market: MarketState): string | null {
  if (phase === 'open') return null
  if (phase === 'just-closed') return 'Most traded first'
  return formatSinceCloseLabel(market.lastCloseAt)
}

const stocks = (count: number) => `${count} ${count === 1 ? 'stock' : 'stocks'}`

/**
 * "55 stocks trading on Solana · 2 with news since the close", or last night while the exchange is open; null when there
 * is nothing to count.
 */
export function countLine(phase: MarketPhase, rows: readonly { stories: number }[]): string | null {
  if (rows.length === 0) return null
  const trading = `${stocks(rows.length)} trading on Solana`
  const withNews = rows.filter((row) => row.stories > 0).length
  if (withNews === 0) return trading
  return `${trading} · ${withNews} with news ${phase === 'open' ? 'last night' : 'since the close'}`
}
