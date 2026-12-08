import { describe, expect, it } from 'vitest'

import { fromBaseUnits, toBaseUnits } from './amount'

describe('toBaseUnits', () => {
  it('moves the point without float error', () => {
    expect(toBaseUnits('12.5', 6)).toBe(12_500_000n)
    expect(toBaseUnits('0.1', 8)).toBe(10_000_000n)
    expect(toBaseUnits('3', 6)).toBe(3_000_000n)
    expect(toBaseUnits('9007199254740993', 0)).toBe(9_007_199_254_740_993n)
  })

  it('refuses an amount with more decimals than the token has', () => {
    expect(toBaseUnits('0.0000001', 6)).toBeNull()
  })
})

describe('fromBaseUnits', () => {
  it('reads the smallest unit back in whole units', () => {
    expect(fromBaseUnits('60198016', 6)).toBeCloseTo(60.198016)
    expect(fromBaseUnits(10_000_000n, 8)).toBeCloseTo(0.1)
  })
})
