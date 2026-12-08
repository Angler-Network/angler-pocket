import { describe, expect, it } from 'vitest'

import { formatChange, getChangeDirection } from './change'

describe('change', () => {
  it('signs gains and losses', () => {
    expect(formatChange(3.456)).toBe('+3.46%')
    expect(formatChange(-0.5)).toBe('-0.50%')
  })

  it('treats a move that rounds to zero as flat, never as -0.00%', () => {
    expect(getChangeDirection(-0.004)).toBe('flat')
    expect(formatChange(-0.004)).toBe('0.00%')
    expect(formatChange(0)).toBe('0.00%')
  })
})
