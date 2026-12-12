import type { MarketState } from '@angler-pocket/shared'

/** What the labels read of the market: a saved widget snapshot has no more than this. */
type MarketSummary = Pick<MarketState, 'isOpen' | 'lastCloseAt' | 'nextOpenAt'>

/** The next open as a weekday and a time in the time zone of the device, for example "Mon, 9:30 AM EST". */
export function formatNextOpen(nextOpenAt: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone,
  }).format(new Date(nextOpenAt))
}

/**
 * The state of the market at `nowMs`, for a state that was computed earlier. A market that was closed when the state was
 * computed and has passed its next open since then is no longer "closed"; when it closed again is not known.
 */
export function formatMarketStateAt(market: MarketSummary, nowMs: number, timeZone?: string): string {
  if (!market.isOpen && nowMs >= Date.parse(market.nextOpenAt)) {
    return `Market opened ${formatNextOpen(market.nextOpenAt, timeZone)}`
  }
  return formatMarketState(market, timeZone)
}

/** An instant with its date, for the "as of" of a recording, for example "Sun, Dec 6, 5:00 AM EST". */
export function formatAsOf(asOf: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone,
  }).format(new Date(asOf))
}

export function weekdayOf(closeAt: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(new Date(closeAt))
}

/** The label of the move since the last close of the exchange, for example "On Solana since Tue close". */
export function formatSinceClose(closeAt: string, timeZone?: string): string {
  return `On Solana since ${weekdayOf(closeAt, timeZone)} close`
}

/** The label of the move since the close that came before the article, when that is not the last close. */
export function formatSinceCloseBeforeArticle(closeAt: string, timeZone?: string): string {
  return `On Solana since ${weekdayOf(closeAt, timeZone)} close, before the article`
}

/** "Market closed · opens Mon, 9:30 AM EST", or "Market open" when the exchange is trading. */
export function formatMarketState(market: MarketSummary, timeZone?: string): string {
  if (market.isOpen) return 'Market open'
  return `Market closed · opens ${formatNextOpen(market.nextOpenAt, timeZone)}`
}
