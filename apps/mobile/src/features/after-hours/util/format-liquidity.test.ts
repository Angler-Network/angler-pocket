import { describe, expect, it } from 'vitest'

import { formatLiquidity } from './format-liquidity'

describe('formatLiquidity', () => {
  it('tells an unknown reserve from an empty pool and a real one', () => {
    expect(formatLiquidity(null)).toBe('Unknown')
    expect(formatLiquidity(0)).toBe('No pool')
    expect(formatLiquidity(3591.79)).toBe('$3.59K')
    expect(formatLiquidity(4_041_631.44)).toBe('$4.04M')
    expect(formatLiquidity(796_900)).toBe('$797K')
    expect(formatLiquidity(412.5)).toBe('$413')
  })
})
