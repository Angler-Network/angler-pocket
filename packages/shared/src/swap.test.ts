import { describe, expect, it } from 'vitest'

import { swapRequestSchema } from './swap'

const request = {
  taker: '11111111111111111111111111111111',
  mint: 'So11111111111111111111111111111111111111112',
  side: 'buy',
  amount: '12.5',
}

describe('swapRequestSchema', () => {
  it('accepts a plain decimal amount', () => {
    expect(swapRequestSchema.safeParse(request).success).toBe(true)
  })

  it.each(['-1', '1e3', '.5', '1,5', '', '1.'])('refuses the amount %j', (amount) => {
    expect(swapRequestSchema.safeParse({ ...request, amount }).success).toBe(false)
  })

  it('refuses a mint that is not a Solana address', () => {
    expect(swapRequestSchema.safeParse({ ...request, mint: 'NVDA' }).success).toBe(false)
  })
})
