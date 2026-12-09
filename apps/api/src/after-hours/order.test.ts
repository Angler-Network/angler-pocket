import { describe, expect, it } from 'vitest'

import { isThin, orderFeed } from './order'

const FLOOR = 10_000

// id, published, liquidity of the top pool
const stories: [string, string, number | null][] = [
  ['thin-new', '2026-12-08T14:00:00Z', 0],
  ['thin-old', '2026-12-08T13:00:00Z', 18.6],
  ['deep-new', '2026-12-08T12:00:00Z', 250_000],
  ['deep-old', '2026-12-07T22:00:00Z', 3_900_000],
  ['unknown-pool', '2026-12-08T11:30:00Z', null],
  ['at-the-floor', '2026-12-08T10:00:00Z', FLOOR],
]

describe('the feed order and the thin flag', () => {
  const items = stories.map(([id, publishedAt, liquidityUsd]) => ({
    id,
    publishedAt,
    thinLiquidity: isThin(liquidityUsd, FLOOR),
  }))

  it('marks a pool below the floor, or with no known reserve, as thin; the floor itself is not thin', () => {
    expect(Object.fromEntries(items.map(({ id, thinLiquidity }) => [id, thinLiquidity]))).toEqual({
      'thin-new': true,
      'thin-old': true,
      'deep-new': false,
      'deep-old': false,
      'unknown-pool': true,
      'at-the-floor': false,
    })
  })

  it('puts deep pools first and thin pools last, newest first in each', () => {
    expect(orderFeed(items).map(({ id }) => id)).toEqual([
      'deep-new',
      'at-the-floor',
      'deep-old',
      'thin-new',
      'thin-old',
      'unknown-pool',
    ])
  })
})
