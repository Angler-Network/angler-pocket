import type { ComparisonRow } from '@angler-pocket/shared'

import { signOf } from '../../../lib/change'
import { formatUtcMoment } from '../../../lib/utc-clock'

const POINT_DIGITS = 2

/** A difference of two moves in percentage points, signed, for example "+0.31 pp". A difference that rounds to zero has no sign. */
export function formatPoints(points: number): string {
  const rounded = Number(points.toFixed(POINT_DIGITS))
  return `${signOf(rounded)}${Math.abs(rounded).toFixed(POINT_DIGITS)} pp`
}

/** The window of the two moves, from the close after the headline to the last close, in UTC: the same on every phone. */
export function formatWindow(startAt: string, endAt: string): string {
  return `${formatUtcMoment(startAt)} to ${formatUtcMoment(endAt)}`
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
