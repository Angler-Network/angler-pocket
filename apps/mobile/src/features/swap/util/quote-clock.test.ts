import { describe, expect, it } from 'vitest'

import { quoteSecondsLeft } from './quote-clock'

describe('quoteSecondsLeft', () => {
  it('counts down from the arrival of the quote and stops at zero', () => {
    expect(quoteSecondsLeft(30, 1_000, 1_000)).toBe(30)
    expect(quoteSecondsLeft(30, 1_000, 11_500)).toBe(20)
    expect(quoteSecondsLeft(30, 1_000, 31_000)).toBe(0)
    expect(quoteSecondsLeft(30, 1_000, 90_000)).toBe(0)
  })
})
