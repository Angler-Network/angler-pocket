import { describe, expect, it } from 'vitest'

import { formatUtcClock, formatUtcMoment } from './utc-clock'

describe('formatUtcClock', () => {
  it('writes the minute in UTC', () => {
    expect(formatUtcClock(Date.parse('2026-12-13T18:05:59.000Z'))).toBe('18:05 UTC')
    expect(formatUtcClock(Date.parse('2026-12-13T00:00:00+03:00'))).toBe('21:00 UTC')
  })

  it('writes the date and the minute of an article', () => {
    expect(formatUtcMoment('2026-12-13T14:05:41.000Z')).toBe('2026-12-13 14:05 UTC')
    expect(formatUtcMoment('2026-12-13T23:59:00+03:00')).toBe('2026-12-13 20:59 UTC')
  })
})
