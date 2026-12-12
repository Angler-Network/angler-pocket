import { describe, expect, it } from 'vitest'

import { holdingLine } from './holding-line'

describe('holdingLine', () => {
  it('names the amount and the value of the holding', () => {
    expect(holdingLine({ amount: 1_862_345.6, symbol: 'GRASS', valueUsd: 602_710.4 })).toBe(
      'You hold 1.86M GRASS · $602,710',
    )
  })

  it('leaves the value out while the token has no price', () => {
    expect(holdingLine({ amount: 12.5, symbol: 'ABC', valueUsd: null })).toBe('You hold 12.5 ABC')
  })

  it('keeps the cents of a small holding', () => {
    expect(holdingLine({ amount: 3, symbol: 'ABC', valueUsd: 12.3 })).toBe('You hold 3 ABC · $12.30')
  })
})
