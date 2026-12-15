import { describe, expect, it } from 'vitest'

import { formatTick, priceTicks } from './price-scale'

describe('priceTicks', () => {
  it('puts round prices of a stock night on the scale', () => {
    expect(priceTicks(127.31, 131.92)).toEqual({ values: [128, 129, 130, 131], decimals: 0 })
  })

  it('keeps the decimals of a half step on every value', () => {
    const ticks = priceTicks(126.8, 134.1)
    expect(ticks.values).toEqual([127.5, 130, 132.5])
    expect(ticks.values.map((value) => formatTick(value, ticks.decimals))).toEqual(['127.5', '130.0', '132.5'])
  })

  // Float steps print 0.30000000000000004 unless each value is rounded to the step.
  it('gives clean values for a token under a cent', () => {
    const ticks = priceTicks(0.0000123, 0.0000161)
    expect(ticks).toEqual({ values: [0.000013, 0.000014, 0.000015, 0.000016], decimals: 6 })
    expect(formatTick(0.000013, ticks.decimals)).toBe('0.000013')
  })

  it('always gives three to five ticks inside the range', () => {
    const ranges: [number, number][] = [
      [0.1, 12.6],
      [97_012, 98_455],
      [1, 1.0004],
      [10, 19.99],
      [142.5, 147.5],
      [0.98, 1.02],
    ]
    for (const [low, high] of ranges) {
      const { values } = priceTicks(low, high)
      expect(values.length).toBeGreaterThanOrEqual(3)
      expect(values.length).toBeLessThanOrEqual(5)
      expect(values.every((value) => value >= low && value <= high)).toBe(true)
    }
  })

  it('has no ticks for a flat or broken range', () => {
    expect(priceTicks(5, 5).values).toEqual([])
    expect(priceTicks(Number.NaN, 5).values).toEqual([])
  })
})

describe('formatTick', () => {
  it('groups thousands and carries no currency sign', () => {
    expect(formatTick(97_500, 0)).toBe('97,500')
  })
})
