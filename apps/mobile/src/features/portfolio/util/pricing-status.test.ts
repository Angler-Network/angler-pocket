import { describe, expect, it } from 'vitest'

import { getPricingStatus } from './pricing-status'

const priced = { valueUsd: 10 }
const unpriced = { valueUsd: null }

describe('getPricingStatus', () => {
  it('tells an empty wallet from a wallet without prices', () => {
    expect(getPricingStatus([])).toEqual({ kind: 'empty' })
    expect(getPricingStatus([unpriced, unpriced])).toEqual({ kind: 'none' })
  })

  it('counts the holdings the total leaves out', () => {
    expect(getPricingStatus([priced, unpriced, unpriced])).toEqual({ kind: 'partial', unpriced: 2 })
    expect(getPricingStatus([priced, priced])).toEqual({ kind: 'full' })
  })
})
