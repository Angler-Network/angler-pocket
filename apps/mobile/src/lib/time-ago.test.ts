import { describe, expect, it } from 'vitest'

import { formatAge, formatTimeAgo } from './time-ago'

const NOW = Date.parse('2026-12-08T12:00:00.000Z')

describe('formatTimeAgo', () => {
  it('counts minutes, hours and days', () => {
    expect(formatTimeAgo('2026-12-08T11:55:00.000Z', NOW)).toBe('5m ago')
    expect(formatTimeAgo('2026-12-08T09:00:00.000Z', NOW)).toBe('3h ago')
    expect(formatTimeAgo('2026-12-05T12:00:00.000Z', NOW)).toBe('3d ago')
  })

  it('reads a fresh or future time as just now', () => {
    expect(formatTimeAgo('2026-12-08T11:59:30.000Z', NOW)).toBe('just now')
    expect(formatTimeAgo('2026-12-08T13:00:00.000Z', NOW)).toBe('just now')
  })
})

describe('formatAge', () => {
  it('prints the compact age of a feed row, with no "ago"', () => {
    expect(formatAge('2026-12-08T11:59:30.000Z', NOW)).toBe('now')
    expect(formatAge('2026-12-08T11:52:00.000Z', NOW)).toBe('8m')
    expect(formatAge('2026-12-08T09:00:00.000Z', NOW)).toBe('3h')
    expect(formatAge('2026-12-06T12:00:00.000Z', NOW)).toBe('2d')
  })
})
