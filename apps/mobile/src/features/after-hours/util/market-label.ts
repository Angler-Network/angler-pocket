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

/** "Market closed · opens Mon, 9:30 AM EST", or "Market open" when the exchange is trading. */
export function formatMarketState(market: MarketState, timeZone?: string): string {
  if (market.isOpen) return 'Market open'
  return `Market closed · opens ${formatNextOpen(market.nextOpenAt, timeZone)}`
}
