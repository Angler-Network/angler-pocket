import type { MarketState } from '@angler-pocket/shared'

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
export function formatMarketStateAt(market: MarketState, nowMs: number, timeZone?: string): string {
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

/** The label of the move since the close that came before the article, for example "On Solana since Fri close". */
export function formatSinceClose(closeAt: string, timeZone?: string): string {
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(new Date(closeAt))
  return `On Solana since ${weekday} close`
}

/** The chip of a story that came out while the exchange was closed, for example "Came out after the Fri close". */
export function formatCameOutAfterClose(closeAt: string, timeZone?: string): string {
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(new Date(closeAt))
  return `Came out after the ${weekday} close`
}

/** "Market closed · opens Mon, 9:30 AM EST", or "Market open now" when the exchange is trading. */
export function formatMarketState(market: MarketState, timeZone?: string): string {
  if (market.isOpen) return 'Market open now'
  return `Market closed · opens ${formatNextOpen(market.nextOpenAt, timeZone)}`
}
