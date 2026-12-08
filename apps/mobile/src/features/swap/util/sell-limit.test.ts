import { describe, expect, it } from 'vitest'

import { exceedsBalance, maxAmountText } from './sell-limit'

describe('exceedsBalance', () => {
  it('blocks an amount above the balance and lets one at or below it through', () => {
    expect(exceedsBalance('9.7', 9.664944)).toBe(true)
    expect(exceedsBalance('9.664944', 9.664944)).toBe(false)
    expect(exceedsBalance('1', 0)).toBe(true)
  })

  it('never blocks when the balance is not known', () => {
    expect(exceedsBalance('1000000', null)).toBe(false)
  })
})

describe('maxAmountText', () => {
  it('writes the balance as plain digits, rounded down, without trailing zeros', () => {
    expect(maxAmountText(9.664944)).toBe('9.664944')
    expect(maxAmountText(3)).toBe('3')
    expect(maxAmountText(0.123456789)).toBe('0.12345678')
    expect(maxAmountText(0.00000001)).toBe('0.00000001')
  })
})
