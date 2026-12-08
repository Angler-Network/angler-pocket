import { describe, expect, it } from 'vitest'

import { swapRequestSchema } from './swap'

const request = {
  taker: '11111111111111111111111111111111',
  mint: 'So11111111111111111111111111111111111111112',
  side: 'buy',
}

describe('swapRequestSchema amount', () => {
  // The amount becomes a BigInt on the backend: a sign, an exponent or a bare point must never get that far.
  it.each([
    ['12.5', true],
    ['0.000001', true],
    ['-1', false],
    ['1e3', false],
    ['.5', false],
    ['1.', false],
    ['1,5', false],
    ['', false],
  ])('amount %j is accepted: %s', (amount, accepted) => {
    expect(swapRequestSchema.safeParse({ ...request, amount }).success).toBe(accepted)
  })
})
