import { describe, expect, it } from 'vitest'

import { formatAge } from './format-age'

const now = new Date('2026-12-08T12:00:00.000Z')
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString()
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

describe('formatAge', () => {
  it('counts minutes, hours and days', () => {
    expect(formatAge(ago(30_000), now)).toBe('now')
    expect(formatAge(ago(5 * MINUTE), now)).toBe('5 m ago')
    expect(formatAge(ago(3 * HOUR + 10 * MINUTE), now)).toBe('3 h ago')
    expect(formatAge(ago(2 * DAY), now)).toBe('2 d ago')
  })

  it('shows a date once the item is older than a week', () => {
    expect(formatAge(ago(10 * DAY), now)).toBe('Nov 28')
  })

  it('treats a publish time slightly in the future as now', () => {
    expect(formatAge(ago(-5 * MINUTE), now)).toBe('now')
  })
})
