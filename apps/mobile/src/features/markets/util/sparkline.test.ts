import { describe, expect, it } from 'vitest'

import { hasSparkline, sparklineColorVariable, sparklinePath } from './sparkline'

const SIZE = { width: 64, height: 28, strokeWidth: 2 }

describe('sparklinePath', () => {
  it('runs from the left edge to the right edge, the low price at the bottom of the box and the high at the top', () => {
    expect(sparklinePath([10, 20, 15], SIZE)).toBe('M0.00 27.00 L32.00 1.00 L64.00 14.00')
  })

  it('draws a series that never moved as a line through the middle', () => {
    expect(sparklinePath([5, 5, 5], SIZE)).toBe('M0.00 14.00 L32.00 14.00 L64.00 14.00')
  })

  it('stays inside the box with the stroke', () => {
    const ys = [...sparklinePath([1, 9, 3, 7], SIZE).matchAll(/ (\d+\.\d+)/g)].map((match) => Number(match[1]))
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(SIZE.strokeWidth / 2)
    expect(Math.max(...ys)).toBeLessThanOrEqual(SIZE.height - SIZE.strokeWidth / 2)
  })
})

describe('sparklineColorVariable', () => {
  it('is green for a gain and red for a loss', () => {
    expect(sparklineColorVariable(0.5)).toBe('--color-app-up')
    expect(sparklineColorVariable(-0.5)).toBe('--color-app-down')
  })

  it('is grey for a move that rounds to 0.00%, and for none', () => {
    expect(sparklineColorVariable(0)).toBe('--color-app-muted')
    expect(sparklineColorVariable(0.004)).toBe('--color-app-muted')
    expect(sparklineColorVariable(-0.004)).toBe('--color-app-muted')
    expect(sparklineColorVariable(null)).toBe('--color-app-muted')
  })
})

describe('hasSparkline', () => {
  it('needs two points to make a line', () => {
    expect(hasSparkline([])).toBe(false)
    expect(hasSparkline([1])).toBe(false)
    expect(hasSparkline([1, 2])).toBe(true)
  })
})
