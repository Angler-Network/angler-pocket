import { describe, expect, it } from 'vitest'

import { formatMultiplier, isScaled } from './multiplier-label'

describe('multiplier label', () => {
  it('writes the multiplier with four decimals', () => {
    expect(formatMultiplier(8)).toBe('x8.0000')
    expect(formatMultiplier(1.0028200945446666)).toBe('x1.0028')
  })

  it('treats only a multiplier other than 1 as a scaling to show', () => {
    expect(isScaled({ multiplier: 1 })).toBe(false)
    expect(isScaled({ multiplier: 1.0028 })).toBe(true)
  })
})
