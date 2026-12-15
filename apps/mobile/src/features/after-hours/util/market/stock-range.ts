import type { OhlcvTimeframe } from '@angler-pocket/shared'

import { weekdayAt } from '../../../../lib/market/exchange-time'
import type { ChartPoint } from '../../../../lib/chart/chart-points'
import { timeframePhrase } from '../../../../lib/format/timeframe-phrase'

export type StockRange = 'close' | 'day' | 'week' | 'month' | 'quarter'

type StockRangeOption = {
  id: StockRange
  /** On the chip. */
  label: string
  /** The candles that draw the range. "Since close" is cut from the hourly week. */
  timeframe: OhlcvTimeframe
  /** After the move, for example "-3.07% past week"; null for "Since close", which names the close itself. */
  phrase: string | null
}

export const stockRanges: readonly StockRangeOption[] = [
  { id: 'close', label: 'Since close', timeframe: '7d', phrase: null },
  { id: 'day', label: '1D', timeframe: '24h', phrase: timeframePhrase['24h'] },
  { id: 'week', label: '1W', timeframe: '7d', phrase: timeframePhrase['7d'] },
  { id: 'month', label: '1M', timeframe: '30d', phrase: timeframePhrase['30d'] },
  { id: 'quarter', label: '3M', timeframe: '90d', phrase: timeframePhrase['90d'] },
]

export function stockRange(id: StockRange): StockRangeOption {
  return stockRanges.find((option) => option.id === id) ?? stockRanges[0]!
}

/** What the move next to the price is measured over: "since Fri close", or the range, for example "past week". */
export function rangeCaption(range: StockRange, lastCloseAt: string, timeZone?: string): string {
  return stockRange(range).phrase ?? `since ${weekdayAt(lastCloseAt, timeZone)} close`
}

/**
 * The line from the last exchange close to now, cut from hourly candles. It starts at the token price of the close, so the
 * line, the dashed close line and the move in the header all start from one number. Null when the close is older than
 * the candles (a long holiday) or nothing has traded since it.
 */
export function sinceClosePoints(
  hourly: readonly ChartPoint[],
  lastCloseAt: string,
  priceAtCloseUsd: number,
): ChartPoint[] | null {
  const closeSeconds = Math.floor(Date.parse(lastCloseAt) / 1000)
  const first = hourly[0]
  if (first === undefined || first.time > closeSeconds) return null
  const after = hourly.filter((point) => point.time > closeSeconds)
  return after.length === 0 ? null : [{ time: closeSeconds, close: priceAtCloseUsd }, ...after]
}

/**
 * The move beside the price. "Since close" is read off the two numbers on the screen, the price shown and the close
 * line, so a price and a move can never come from two reads of the feed. The other ranges use the move across the line.
 */
export function headerMovePct(
  range: StockRange,
  priceUsd: number | null,
  priceAtCloseUsd: number,
  rangeChangePct: number | null,
): number | null {
  if (range !== 'close') return rangeChangePct
  if (priceUsd === null || !Number.isFinite(priceUsd) || !Number.isFinite(priceAtCloseUsd) || priceAtCloseUsd <= 0)
    return null
  return 100 * (priceUsd / priceAtCloseUsd - 1)
}
