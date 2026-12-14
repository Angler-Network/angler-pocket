import type { ComparisonRow } from '@angler-pocket/shared'

import { signOf } from '../../../lib/change'
import { formatUtcClock, formatUtcMoment } from '../../../lib/utc-clock'

const POINT_DIGITS = 2
const MS_PER_MINUTE = 60_000
const MINUTES_PER_HOUR = 60

/** A difference of two moves in percentage points, signed, for example "+0.31 pp". A difference that rounds to zero has no sign. */
export function formatPoints(points: number): string {
  const rounded = Number(points.toFixed(POINT_DIGITS))
  return `${signOf(rounded)}${Math.abs(rounded).toFixed(POINT_DIGITS)} pp`
}

/** The window of the two moves, from the close after the headline to the last close, in UTC: the same on every phone. */
export function formatWindow(startAt: string, endAt: string): string {
  return `${formatUtcMoment(startAt)} to ${formatUtcMoment(endAt)}`
}

/** Whole minutes from the headline to the first shared price, rounded; never negative. */
export function gapMinutes(since: string, startAt: string): number {
  return Math.max(0, Math.round((Date.parse(startAt) - Date.parse(since)) / MS_PER_MINUTE))
}

/** A length of time as "55 min", "1 h" or "1 h 5 min". */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  const rest = minutes % MINUTES_PER_HOUR
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

/**
 * How long the stock had no shared price after the headline: "Headline 12:05 UTC, first shared price 13:00 UTC (55 min
 * later)". The first shared price is the close of the first candle at or after the headline, so the move is read from
 * there and not from the headline.
 */
export function describeHeadlineGap(since: string, startAt: string): string {
  const minutes = gapMinutes(since, startAt)
  const later = minutes === 0 ? 'at the same time' : `${formatMinutes(minutes)} later`
  return `Headline ${formatUtcClock(Date.parse(since))}, first shared price ${formatUtcClock(Date.parse(startAt))} (${later})`
}

/**
 * The difference in words, the leader first: "xStocks is 0.31 pp ahead of Backpack". Two moves that differ by less than
 * a hundredth of a point are the same move; "ahead" is about the size of the move, so two falls read right as well.
 */
export function describeGap(rows: readonly [ComparisonRow, ComparisonRow], gapPp: number): string {
  const rounded = Number(Math.abs(gapPp).toFixed(POINT_DIGITS))
  if (rounded === 0) return `${rows[0].issuerName} and ${rows[1].issuerName} moved the same`
  const [ahead, behind] = gapPp > 0 ? rows : [rows[1], rows[0]]
  return `${ahead.issuerName} is ${rounded.toFixed(POINT_DIGITS)} pp ahead of ${behind.issuerName}`
}

export const NOT_PROOF_NOTE = 'A gap between two pools is not proof of an arbitrage.'
