import { describe, expect, it } from 'vitest'

import { isCompact, visibleRows, widgetMarketLine } from './widget-layout'

describe('visibleRows', () => {
  it.each([
    ['a tall 4x2', 224, 3, 3],
    ['a short 4x2', 130, 3, 2],
    ['a 4x1', 70, 3, 1],
    ['a height that is not known yet', 0, 3, 3],
    ['fewer rows than room', 224, 2, 2],
  ])('%s shows %i dp as %i rows', (_name, height, available, expected) => {
    expect(visibleRows(height, available)).toBe(expected)
  })
})

describe('isCompact', () => {
  it.each([
    [88, true],
    [130, false],
    [0, false],
  ])('%i dp is compact: %s', (height, expected) => {
    expect(isCompact(height)).toBe(expected)
  })
})

describe('widgetMarketLine', () => {
  const at = (iso: string) => `at ${iso}`
  const left = (ms: number) => `${ms / 3_600_000}h`
  const next = '2026-12-14T14:30:00.000Z'

  it.each([
    [
      'closed, before the next open',
      { isOpen: false, nextOpenAt: next },
      '2026-12-13T12:00:00Z',
      'Wall St closed · opens at ' + next,
    ],
    [
      'closed, past the next open',
      { isOpen: false, nextOpenAt: next },
      '2026-12-14T15:00:00Z',
      'Wall St opened at ' + next,
    ],
    [
      'open, with its close',
      { isOpen: true, nextOpenAt: next, nextCloseAt: '2026-12-14T21:00:00Z' },
      '2026-12-14T18:00:00Z',
      'Wall St open · closes in 3h',
    ],
    ['open, with no close known', { isOpen: true, nextOpenAt: next }, '2026-12-14T15:00:00Z', 'Wall St open'],
  ])('%s', (_name, market, now, expected) => {
    expect(widgetMarketLine(market, Date.parse(now), at, left)).toBe(expected)
  })
})
