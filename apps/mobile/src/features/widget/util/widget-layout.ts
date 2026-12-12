import type { MarketState } from '@angler-pocket/shared'

// What a widget spends on its padding, its title line, its footer line and the gaps between them, and what a row costs, in dp.
const FRAME_DP = 72
const ROW_DP = 24
// Below this a widget is a 4x1 strip: it drops its padding and gaps to keep the state line, one row and the attribution.
const COMPACT_BELOW_DP = 120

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
 * The state line of the After Hours widget, on the clock of the exchange: "Wall St closed · opens Mon 9:30 AM ET", or "Wall St
 * open · closes in 3h 12m" while it trades. A market
 * past its next open has not been read since; the line says it opened rather than that it is closed.
 */
export function widgetMarketLine(
  market: Pick<MarketState, 'isOpen' | 'nextOpenAt'> & { nextCloseAt?: string },
  nowMs: number,
  formatExchangeTime: (iso: string) => string,
  formatCountdown: (ms: number) => string,
): string {
  if (market.isOpen) {
    const left = market.nextCloseAt === undefined ? 0 : Date.parse(market.nextCloseAt) - nowMs
    return left > 0 ? `Wall St open · closes in ${formatCountdown(left)}` : 'Wall St open'
  }
  const opens = formatExchangeTime(market.nextOpenAt)
  return nowMs >= Date.parse(market.nextOpenAt) ? `Wall St opened ${opens}` : `Wall St closed · opens ${opens}`
}

/** A widget as low as a 4x1 strip, which needs a tighter frame than a 4x2. An unknown height (0) is not compact. */
export function isCompact(heightDp: number): boolean {
  return heightDp > 0 && heightDp < COMPACT_BELOW_DP
}
