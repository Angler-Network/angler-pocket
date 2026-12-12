import { describe, expect, it } from 'vitest'

import type { BoardRow } from './market-board'
import { gapNoteLabel, poolSizeText, rowAccessibilityLabel } from './row-notes'

describe('poolSizeText', () => {
  it('names the depth of a pool under the deep-pool level and nothing otherwise', () => {
    expect(poolSizeText({ smallPoolUsd: 41_000 })).toBe('$41.0K pool')
    expect(poolSizeText({ smallPoolUsd: null })).toBeNull()
  })
})

describe('gapNoteLabel', () => {
  it('says which way the pool price is from the other venues', () => {
    expect(gapNoteLabel(2.93)).toBe('Pool price 2.9% above all venues')
    expect(gapNoteLabel(-5.04)).toBe('Pool price 5.0% below all venues')
  })
})

describe('rowAccessibilityLabel', () => {
  it('reads the notes that the row shows to the eye', () => {
    const row = {
      ticker: 'FWDI',
      company: 'Forward Industries',
      token: { priceUsd: 2.81 },
      movePct: 6.01,
      sessionPct: null,
      stories: 1,
      smallPoolUsd: 41_000,
      notedGapPct: 2.93,
    } as BoardRow
    expect(rowAccessibilityLabel(row, 'closed')).toBe(
      'FWDI, Forward Industries, $2.81, +6.01%, $41.0K pool, Pool price 2.9% above all venues, 1 story since the close',
    )
  })
})
