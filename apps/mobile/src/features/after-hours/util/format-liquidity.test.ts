import { describe, expect, it } from 'vitest'

import { formatLiquidity } from './format-liquidity'

describe('formatLiquidity', () => {
  it('tells an unknown reserve from an empty pool and a real one', () => {
    expect(formatLiquidity(null)).toBe('Unknown')
    expect(formatLiquidity(0)).toBe('No pool')
    expect(formatLiquidity(3591.79)).toBe('$3,591.79')
  })
})
