export type ChangeDirection = 'up' | 'down' | 'flat'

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
  const direction = getChangeDirection(percent)
  const sign = direction === 'up' ? '+' : direction === 'down' ? '-' : ''
  return `${sign}${formatPercent(Math.abs(percent))}`
}
