import { describe, expect, it } from 'vitest'

import { toRawUnits } from './amount'

describe('toRawUnits', () => {
  // The amount the user types is in the units a wallet shows; a wrong number here is a wrong swap.
  it.each([
    ['plain token', '12.5', 6, '1', 12_500_000n],
    ['no float error', '0.1', 8, '1', 10_000_000n],
    ['beyond 2^53', '9007199254740993', 0, '1', 9_007_199_254_740_993n],
    ['scaled stock, rounded down', '1', 8, '1.0028200945446666', 99_718_783n],
    ['shown amount that equals one raw unit', '1.0028', 4, '1.0028', 10_000n],
    ['more decimals than the token has', '0.0000001', 6, '1', null],
  ])('%s', (_name, amount, decimals, multiplier, expected) => {
    expect(toRawUnits(amount, decimals, multiplier)).toBe(expected)
  })
})
