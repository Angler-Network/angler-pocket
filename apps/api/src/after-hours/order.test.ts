import { describe, expect, it } from 'vitest'

import { isThin, orderFeed } from './order'

const FLOOR = 10_000

// id, published, liquidity of the top pool, move since the article (null: no hourly candles)
const stories: [string, string, number | null, number | null][] = [
  ['thin-new-no-move', '2026-12-08T14:00:00Z', 0, null],
  ['thin-with-move', '2026-12-08T13:00:00Z', 18.6, 1.2],
  ['deep-no-move-new', '2026-12-08T12:00:00Z', 250_000, null],
  ['deep-move-old', '2026-12-07T22:00:00Z', 3_900_000, -0.8],
  ['unknown-pool', '2026-12-08T11:30:00Z', null, null],
  ['deep-move-new', '2026-12-08T11:00:00Z', 80_000, -1.4],
  ['at-the-floor', '2026-12-08T10:00:00Z', FLOOR, 0.5],
]

describe('the feed order and the thin flag', () => {
  const items = stories.map(([id, publishedAt, liquidityUsd, move]) => ({
    id,
    publishedAt,
    moveSinceLastClosePct: move,
    moveSinceClosePct: move,
    moveSincePublishPct: move,
    thinLiquidity: isThin(liquidityUsd, FLOOR),
  }))

  it('marks a pool below the floor, or with no known reserve, as thin; the floor itself is not thin', () => {
    expect(Object.fromEntries(items.map(({ id, thinLiquidity }) => [id, thinLiquidity]))).toEqual({
      'thin-new-no-move': true,
      'thin-with-move': true,
      'deep-no-move-new': false,
      'deep-move-old': false,
      'unknown-pool': true,
      'deep-move-new': false,
      'at-the-floor': false,
    })
  })

  it('puts a deep pool with a move first, a deep pool without one next, thin pools last, newest first in each', () => {
    expect(orderFeed(items).map(({ id }) => id)).toEqual([
      'deep-move-new',
      'at-the-floor',
      'deep-move-old',
      'deep-no-move-new',
      'thin-new-no-move',
      'thin-with-move',
      'unknown-pool',
    ])
  })
})
