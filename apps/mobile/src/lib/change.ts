export type ChangeDirection = 'up' | 'down' | 'flat'

/** The minus sign of a signed figure: U+2212, as wide as the plus, not the hyphen. */
export const MINUS = '\u2212'

/** The sign of a figure that is already rounded to what is shown: none for zero. */
export function signOf(rounded: number): string {
  if (rounded > 0) return '+'
  if (rounded < 0) return MINUS
  return ''
}

export function getChangeDirection(percent: number): ChangeDirection {
  const rounded = Number(percent.toFixed(2))
  if (rounded > 0) return 'up'
  if (rounded < 0) return 'down'
  return 'flat'
}

/** An unsigned percent with two decimals, for a size such as a price impact or a slippage limit. */
export function formatPercent(percent: number): string {
  return `${percent.toFixed(2)}%`
}

/** A signed move, for example +3.46%. A move that rounds to zero carries no sign. */
export function formatChange(percent: number): string {
  return `${signOf(Number(percent.toFixed(2)))}${formatPercent(Math.abs(percent))}`
}
