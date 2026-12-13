import { describe, expect, it } from 'vitest'

import { formatUtcClock } from './utc-clock'

describe('formatUtcClock', () => {
  it('writes the minute in UTC', () => {
    expect(formatUtcClock(Date.parse('2026-12-13T18:05:59.000Z'))).toBe('18:05 UTC')
    expect(formatUtcClock(Date.parse('2026-12-13T00:00:00+03:00'))).toBe('21:00 UTC')
  })
})
