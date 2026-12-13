import { describe, expect, it } from 'vitest'

import { formatGapPct } from './format-gap'

describe('formatGapPct', () => {
  it('signs a gap with a plus or a true minus', () => {
    expect(formatGapPct(0.05)).toBe('+0.05%')
    expect(formatGapPct(-0.06)).toBe('−0.06%')
  })

  it('rounds before the sign, so a tiny gap is 0.00% and never -0.00%', () => {
    expect(formatGapPct(-0.004)).toBe('0.00%')
    expect(formatGapPct(0.004)).toBe('0.00%')
  })
})
