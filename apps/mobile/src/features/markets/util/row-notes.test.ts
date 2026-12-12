import { describe, expect, it } from 'vitest'

import { gapNoteLabel, poolSizeText } from './row-notes'

describe('poolSizeText', () => {
  it('names the depth of a smaller pool and nothing for a deep one', () => {
    expect(poolSizeText({ deepPool: false, token: { liquidityUsd: 41_000 } })).toBe('$41.0K pool')
    expect(poolSizeText({ deepPool: true, token: { liquidityUsd: 2_350_000 } })).toBeNull()
    expect(poolSizeText({ deepPool: false, token: { liquidityUsd: null } })).toBeNull()
  })
})

describe('gapNoteLabel', () => {
  it('says which way the pool price is from the other venues', () => {
    expect(gapNoteLabel(2.93)).toBe('Pool price 2.9% above all venues')
    expect(gapNoteLabel(-5.04)).toBe('Pool price 5.0% below all venues')
  })
})
