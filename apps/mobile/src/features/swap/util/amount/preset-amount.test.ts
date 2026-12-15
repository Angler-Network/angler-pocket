import { describe, expect, it } from 'vitest'

import { presetAmountText } from './preset-amount'

describe('presetAmountText', () => {
  // The Sell button sells what the wallet holds, rounded down so the wallet never refuses it.
  it.each([
    [9.123456789, '9.12345678'],
    [9.664944, '9.664944'],
    [4.35, '4.35'],
    [0.29, '0.29'],
    [0, ''],
    [null, ''],
  ])('a sell with a balance of %s starts with %j', (balance, expected) => {
    expect(presetAmountText('sell', balance, '10')).toBe(expected)
  })
})
