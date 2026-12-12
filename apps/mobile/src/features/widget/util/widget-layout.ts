import type { MarketState } from '@angler-pocket/shared'

// What a widget spends on its padding, its title line, its footer line and the gaps between them, and what a row costs, in dp.
const FRAME_DP = 66
const ROW_DP = 24

/**
 * How many of `available` rows fit a widget of this height. A launcher gives a 4x2 widget anything from a hand's breadth
 * to twice that, and a widget that has been resized to 4x1 is lower still: rows that do not fit are left out, never cut.
 * An unknown height (0) shows them all.
 */
export function visibleRows(heightDp: number, available: number): number {
  if (!(heightDp > 0)) return available
  return Math.max(1, Math.min(available, Math.floor((heightDp - FRAME_DP) / ROW_DP)))
}

/**
 * The state line of the After Hours widget, on the clock of the exchange: "Wall St closed · opens Mon 9:30 AM ET". A market
 * past its next open has not been read since; the line says it opened rather than that it is closed.
 */
export function widgetMarketLine(
  market: Pick<MarketState, 'isOpen' | 'nextOpenAt'>,
  nowMs: number,
  formatExchangeTime: (iso: string) => string,
): string {
  if (market.isOpen) return 'Wall St open'
  const opens = formatExchangeTime(market.nextOpenAt)
  return nowMs >= Date.parse(market.nextOpenAt) ? `Wall St opened ${opens}` : `Wall St closed · opens ${opens}`
}
