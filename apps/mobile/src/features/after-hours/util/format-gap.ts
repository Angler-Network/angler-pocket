const GAP_DIGITS = 2

/** A gap in percent with its sign, for example "+0.05%" or "-0.06%". */
export function formatGapPct(percent: number): string {
  return `${percent >= 0 ? '+' : ''}${percent.toFixed(GAP_DIGITS)}%`
}
