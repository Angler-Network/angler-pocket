import { describe, expect, it } from 'vitest'

import { fromRawUnits, toBaseUnits, toRawUnits } from './amount'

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

describe('toRawUnits', () => {
  it('is the plain conversion for a token without a scaled UI amount', () => {
    expect(toRawUnits('12.5', 6, '1')).toBe(12_500_000n)
  })

  it('takes the multiplier out, rounding down, so a shown balance is never exceeded', () => {
    // A wallet that shows 1.0028 units holds 1 unit raw when the multiplier is 1.0028.
    expect(toRawUnits('1.0028', 4, '1.0028')).toBe(10_000n)
    expect(toRawUnits('1', 8, '1.0028200945446666')).toBe(99_718_783n)
  })

  it('refuses an amount with too many decimals', () => {
    expect(toRawUnits('0.000000001', 8, '1.5')).toBeNull()
  })
})

describe('fromRawUnits', () => {
  it('reads the raw amount back in the units a wallet shows', () => {
    expect(fromRawUnits('60198016', 6, '1')).toBeCloseTo(60.198016)
    expect(fromRawUnits(10_000n, 4, '1.0028')).toBeCloseTo(1.0028)
  })
})
