import { describe, expect, it } from 'vitest'

import { passesRule, ruleReason, withRule } from './alert-rules'

const story = (move: number | null, liquidityUsd: number | null) => ({
  moveSinceLastClosePct: move,
  token: { liquidityUsd },
})
const move2 = { minMovePct: 2, minLiquidityUsd: null }
const floor1M = { minMovePct: null, minLiquidityUsd: 1_000_000 }

describe('passesRule', () => {
  it('lets every story through when there is no rule or both conditions are off', () => {
    expect(passesRule(story(0.1, 10), undefined)).toBe(true)
    expect(passesRule(story(null, null), { minMovePct: null, minLiquidityUsd: null })).toBe(true)
  })

  it('waits for the move to reach the threshold, up or down, and counts the threshold itself', () => {
    expect(passesRule(story(1.99, 5e6), move2)).toBe(false)
    expect(passesRule(story(2, 5e6), move2)).toBe(true)
    expect(passesRule(story(3.1, 5e6), move2)).toBe(true)
    expect(passesRule(story(-2.5, 5e6), move2)).toBe(true)
    expect(passesRule(story(-1.5, 5e6), move2)).toBe(false)
  })

  it('does not fire on a move it cannot read', () => {
    expect(passesRule(story(null, 5e6), move2)).toBe(false)
  })

  it('waits for the pool to hold the floor, and for a reading of it', () => {
    expect(passesRule(story(0, 999_999), floor1M)).toBe(false)
    expect(passesRule(story(0, 1_000_000), floor1M)).toBe(true)
    expect(passesRule(story(0, null), floor1M)).toBe(false)
  })

  it('needs both conditions when both are on', () => {
    const both = { minMovePct: 2, minLiquidityUsd: 1_000_000 }
    expect(passesRule(story(3, 2e6), both)).toBe(true)
    expect(passesRule(story(3, 5e5), both)).toBe(false)
    expect(passesRule(story(1, 2e6), both)).toBe(false)
  })
})

describe('ruleReason', () => {
  it('says why the alert fired', () => {
    expect(ruleReason(story(3.1, 2_350_000), move2)).toBe('Moved +3.10%, your threshold 2%')
    expect(ruleReason(story(-2.5, 2_350_000), { minMovePct: 2, minLiquidityUsd: 1_000_000 })).toBe(
      'Moved −2.50%, your threshold 2% · pool $2.35M, your floor $1.00M',
    )
    expect(ruleReason(story(3.1, 2_350_000), floor1M)).toBe('pool $2.35M, your floor $1.00M')
  })

  it('says nothing without a rule', () => {
    expect(ruleReason(story(3.1, 2_350_000), undefined)).toBeNull()
  })
})

describe('withRule', () => {
  it('sets a rule and removes it when both conditions are off', () => {
    const set = withRule({}, 'NVDA', move2)
    expect(set).toEqual({ NVDA: move2 })
    expect(withRule(set, 'TSLA', floor1M)).toEqual({ NVDA: move2, TSLA: floor1M })
    expect(withRule(set, 'NVDA', { minMovePct: null, minLiquidityUsd: null })).toEqual({})
  })
})
