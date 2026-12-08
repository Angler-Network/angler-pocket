export type ChangeDirection = 'up' | 'down' | 'flat'

export function getChangeDirection(percent: number): ChangeDirection {
  const rounded = Number(percent.toFixed(2))
  if (rounded > 0) return 'up'
  if (rounded < 0) return 'down'
  return 'flat'
}

export function formatChange(percent: number): string {
  const direction = getChangeDirection(percent)
  const sign = direction === 'up' ? '+' : direction === 'down' ? '-' : ''
  return `${sign}${Math.abs(percent).toFixed(2)}%`
}
