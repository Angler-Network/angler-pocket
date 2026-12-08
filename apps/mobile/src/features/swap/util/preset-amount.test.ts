import { describe, expect, it } from 'vitest'

import { presetAmountText } from './preset-amount'

describe('presetAmountText', () => {
  // The Sell button sells what the wallet holds, rounded down so the wallet never refuses it; the Buy button spends the set amount.
  it.each([
    ['buy', null, '10', '10'],
    ['buy', 123.4, '10', '10'],
    ['sell', 9.664944, '10', '9.664944'],
    ['sell', 0, '10', ''],
    ['sell', null, '10', ''],
  ] as const)('%s with a balance of %s gives %j', (side, balance, quick, expected) => {
    expect(presetAmountText(side, balance, quick)).toBe(expected)
  })
})
