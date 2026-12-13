import { signOf } from '../../../lib/change'

const GAP_DIGITS = 2

/** A gap in percent with its sign, for example "+0.05%" or "\u22120.06%". A gap that rounds to zero carries no sign. */
export function formatGapPct(percent: number): string {
  const rounded = Number(percent.toFixed(GAP_DIGITS))
  return `${signOf(rounded)}${Math.abs(rounded).toFixed(GAP_DIGITS)}%`
}
