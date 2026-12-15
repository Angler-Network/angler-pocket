import { describe, expect, it } from 'vitest'

import { formatChange, formatPercent, formatSigned, getChangeDirection } from './change'

describe('change', () => {
  it('signs gains and losses', () => {
    expect(formatChange(3.456)).toBe('+3.46%')
    expect(formatChange(-0.5)).toBe('−0.50%')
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

describe('formatSigned', () => {
  it('rounds to the digits, adds the unit and signs with a true minus', () => {
    expect(formatSigned(1.84, 1, '%')).toBe('+1.8%')
    expect(formatSigned(-0.314, 2, ' pp')).toBe('\u22120.31 pp')
  })

  it('has no sign when the figure rounds to zero', () => {
    expect(formatSigned(-0.04, 1, '%')).toBe('0.0%')
  })
})
