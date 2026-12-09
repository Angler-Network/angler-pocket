import { describe, expect, it } from 'vitest'

import { formatMultiplier, formatScalingCompact, formatScalingNote, isScaled, rawPriceOf } from './multiplier-label'

describe('multiplier label', () => {
  it('writes the multiplier with four decimals', () => {
    expect(formatMultiplier(8)).toBe('x8.0000')
    expect(formatMultiplier(1.0028200945446666)).toBe('x1.0028')
  })

  it('writes the note under the price', () => {
    expect(formatScalingNote(8)).toBe('x8.0000 adjusted, Token-2022')
  })

  it('treats only a multiplier other than 1 as a scaling to show', () => {
    expect(isScaled({ multiplier: 1 })).toBe(false)
    expect(isScaled({ multiplier: 1.0028 })).toBe(true)
  })

  // Where space is small, a stock that is not scaled shows nothing at all.
  it.each([
    [1, null],
    [8, 'x8 adj.'],
    [1.0261, 'x1.0261 adj.'],
    [1.0028200945446666, 'x1.0028 adj.'],
  ])('writes the multiplier %s in the compact form %j', (multiplier, expected) => {
    expect(formatScalingCompact(multiplier)).toBe(expected)
  })

  it('derives the raw price from the displayed price, so the division is exact', () => {
    const multiplier = 1.0028200945
    const displayed = 128.2
    const raw = rawPriceOf(displayed, multiplier)
    expect(raw).toBeCloseTo(128.5615, 4)
    expect(raw! / multiplier).toBeCloseTo(displayed, 10)
    expect(rawPriceOf(null, multiplier)).toBeNull()
  })
})
