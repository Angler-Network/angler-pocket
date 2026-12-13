import { describe, expect, it } from 'vitest'

import { exceedsBalance, maxAmountText } from './sell-limit'

describe('exceedsBalance', () => {
  // Selling more than the wallet holds fails at the wallet; an unknown balance must never block a sale.
  it.each([
    ['9.7', 9.664944, true],
    ['9.664944', 9.664944, false],
    ['1', 0, true],
    ['1000000', null, false],
  ])('%s against a balance of %s: over is %s', (amount, balance, over) => {
    expect(exceedsBalance(amount, balance)).toBe(over)
  })
})

describe('maxAmountText', () => {
  // Max must never ask for more than the wallet shows, and must be plain digits the backend accepts.
  it.each([
    [9.664944, '9.664944'],
    [3, '3'],
    [0.123456789, '0.12345678'],
    [0.00000001, '0.00000001'],
    // The float product of these is a hair under a whole unit: the floor must not turn it into dust.
    [4.35, '4.35'],
    [0.29, '0.29'],
    [4.349999999, '4.34999999'],
  ])('%s becomes %s', (balance, text) => {
    expect(maxAmountText(balance)).toBe(text)
  })
})
