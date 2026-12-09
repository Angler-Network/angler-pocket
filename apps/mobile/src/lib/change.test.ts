import { describe, expect, it } from 'vitest'

import { formatChange, formatPercent, getChangeDirection } from './change'

describe('change', () => {
  it('signs gains and losses', () => {
    expect(formatChange(3.456)).toBe('+3.46%')
    expect(formatChange(-0.5)).toBe('-0.50%')
  })

  it('writes a size as an unsigned percent', () => {
    expect(formatPercent(0.5)).toBe('0.50%')
    expect(formatPercent(12.345)).toBe('12.35%')
  })

  it('treats a move that rounds to zero as flat, never as -0.00%', () => {
    expect(getChangeDirection(-0.004)).toBe('flat')
    expect(formatChange(-0.004)).toBe('0.00%')
    expect(formatChange(0)).toBe('0.00%')
  })
})
