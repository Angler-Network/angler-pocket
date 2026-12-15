import { describe, expect, it } from 'vitest'

import { formatChartTime } from './chart-time'

const newYork = { timeZone: 'America/New_York', zoneLabel: 'ET' }
// 9 PM on Friday in New York is already Saturday on a phone in UTC or east of it.
const fridayEveningSeconds = Date.parse('2026-12-12T02:00:00Z') / 1000

describe('formatChartTime', () => {
  it.each([
    ['close', 'Fri 9:00 PM ET'],
    ['week', 'Fri 9:00 PM ET'],
    ['month', 'Dec 11'],
  ] as const)('reads the %s range on the clock of the exchange', (range, expected) => {
    expect(formatChartTime(fridayEveningSeconds, range, newYork)).toBe(expected)
  })
})
