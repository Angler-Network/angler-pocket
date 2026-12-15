import { type ExchangeClock, formatTimeOnExchange } from '../../../../lib/market/exchange-time'
import type { StockRange } from './stock-range'

const LONG_RANGES: readonly StockRange[] = ['month', 'quarter']

/**
 * A time on the chart, on the clock of the exchange like the caption "since Fri close": "Fri 4:00 PM ET" up to a week,
 * "Nov 12" beyond.
 */
export function formatChartTime(seconds: number, range: StockRange, clock: ExchangeClock): string {
  const iso = new Date(seconds * 1000).toISOString()
  if (!LONG_RANGES.includes(range)) return formatTimeOnExchange(iso, clock)
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: clock.timeZone }).format(
    new Date(iso),
  )
}
