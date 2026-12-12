import { describe, expect, it } from 'vitest'

import { formatChartTime } from './chart-time'

const friday4pmEt = Date.parse('2026-12-04T21:00:00Z') / 1000

describe('formatChartTime', () => {
  it.each([
    ['close', 'Fri 4:00 PM'],
    ['month', 'Dec 4'],
  ] as const)('%s range', (range, expected) => {
    expect(formatChartTime(friday4pmEt, range, 'America/New_York')).toBe(expected)
  })
})
