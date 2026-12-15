import { getChangeDirection } from '../../../../lib/format/change'

type SparklineSize = { width: number; height: number; strokeWidth: number }

const TONE_VARIABLE = { up: '--color-app-up', down: '--color-app-down', flat: '--color-app-muted' } as const

/** The theme color of the line: green or red for the move, grey for a move of exactly 0.00% or none: it is not a gain. */
export function sparklineColorVariable(movePct: number | null): (typeof TONE_VARIABLE)[keyof typeof TONE_VARIABLE] {
  return TONE_VARIABLE[getChangeDirection(movePct ?? 0)]
}

/** A line needs two points; a board that came without a series draws none. */
export function hasSparkline(series: readonly number[]): boolean {
  return series.length >= 2
}

/**
 * The SVG path of the series in a box, the first price at the left edge and the last at the right. The vertical scale is
 * the range of the series, so a flat series is a line in the middle; the stroke is kept inside the box.
 */
export function sparklinePath(series: readonly number[], { height, strokeWidth, width }: SparklineSize): string {
  const low = Math.min(...series)
  const range = Math.max(...series) - low
  const inset = strokeWidth / 2
  const drawable = height - strokeWidth
  const step = width / (series.length - 1)
  return series
    .map((price, index) => {
      const y = range === 0 ? height / 2 : inset + drawable * (1 - (price - low) / range)
      return `${index === 0 ? 'M' : 'L'}${(index * step).toFixed(2)} ${y.toFixed(2)}`
    })
    .join(' ')
}
