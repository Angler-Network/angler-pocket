import { describe, expect, it } from 'vitest'

import { cleanAmountInput, isSwapAmount } from './amount-input'

describe('isSwapAmount', () => {
  it('accepts a positive decimal and refuses zero, empty and malformed text', () => {
    expect(isSwapAmount('12.5')).toBe(true)
    expect(isSwapAmount('0.001')).toBe(true)
    for (const text of ['', '0', '0.0', '.5', '1.', '-1', '1e3']) expect(isSwapAmount(text)).toBe(false)
  })
})

describe('cleanAmountInput', () => {
  it('keeps digits and a single point, and reads a comma as the point', () => {
    expect(cleanAmountInput('12,5')).toBe('12.5')
    expect(cleanAmountInput('1.2.3')).toBe('1.23')
    expect(cleanAmountInput('a1b2')).toBe('12')
  })
})
