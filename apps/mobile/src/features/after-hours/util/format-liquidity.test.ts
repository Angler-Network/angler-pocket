import { describe, expect, it } from 'vitest'

import { formatLiquidity } from './format-liquidity'

describe('formatLiquidity', () => {
  it('tells an unknown reserve from an empty pool and a real one', () => {
    expect(formatLiquidity(null)).toBe('Unknown')
    expect(formatLiquidity(0)).toBe('No pool')
    expect(formatLiquidity(3591.79)).toBe('$3,592')
    expect(formatLiquidity(4_041_631.44)).toBe('$4,041,631')
    expect(formatLiquidity(412.5)).toBe('$412.50')
  })
})
