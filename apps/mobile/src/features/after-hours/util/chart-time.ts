import type { StockRange } from './stock-range'

const LONG_RANGES: readonly StockRange[] = ['month', 'quarter']

/** A time on the chart, in the time zone of the device: "Fri 4:00 PM" up to a week, "Nov 12" beyond. */
export function formatChartTime(seconds: number, range: StockRange, timeZone?: string): string {
  const at = new Date(seconds * 1000)
  if (LONG_RANGES.includes(range)) {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone }).format(at)
  }
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(at)
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone }).format(at)
  return `${weekday} ${time}`
}
