import { describe, expect, it } from 'vitest'

import { publicationGap } from './publication-gap'

describe('publicationGap', () => {
  it.each([
    ['2026-12-14T00:44:27Z', '2026-12-14T03:17:35Z', '2 h 33 min later'],
    ['2026-12-14T00:44:27Z', '2026-12-14T01:29:05Z', '44 min later'],
    ['2026-12-14T00:00:00Z', '2026-12-14T03:00:30Z', '3 h later'],
    ['2026-12-14T00:44:27Z', '2026-12-14T00:44:59Z', 'in the same minute'],
    ['2026-12-14T00:44:27Z', '2026-12-14T00:44:27Z', 'in the same minute'],
    ['2026-12-14T00:44:27Z', '2026-12-14T00:40:00Z', 'in the same minute'],
  ])('%s to %s is %s', (first, later, expected) => {
    expect(publicationGap(first, later)).toBe(expected)
  })
})
