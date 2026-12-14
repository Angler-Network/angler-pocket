import { describe, expect, it } from 'vitest'

import { formatUtcClock, formatUtcMoment, formatUtcWindow } from './utc-clock'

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

describe('formatUtcWindow', () => {
  it('writes only the two times when the window is inside one UTC day', () => {
    expect(formatUtcWindow('2026-12-14T03:00:00.000Z', '2026-12-14T03:17:00.000Z')).toBe('from 03:00 to 03:17 UTC')
  })

  it('writes the month and the day of both ends when the window crosses midnight in UTC', () => {
    expect(formatUtcWindow('2026-12-13T21:59:00.000Z', '2026-12-14T03:17:00.000Z')).toBe(
      'from 12-13 21:59 to 12-14 03:17 UTC',
    )
    expect(formatUtcWindow('2026-12-31T23:59:00.000Z', '2027-01-01T00:01:00.000Z')).toBe(
      'from 12-31 23:59 to 01-01 00:01 UTC',
    )
  })

  it('reads a zone offset as the instant it is, not as the local day', () => {
    expect(formatUtcWindow('2026-12-14T01:30:00+03:00', '2026-12-14T03:17:00.000Z')).toBe(
      'from 12-13 22:30 to 12-14 03:17 UTC',
    )
  })
})
