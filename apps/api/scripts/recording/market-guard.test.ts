import { describe, expect, it } from 'vitest'

import { assertMarketClosed } from './market-guard'

const at = (iso: string) => new Date(iso)
// Tuesday and Wednesday of the New York exchange in winter, in UTC; Friday is the last of the week.
const sessions = [
  { open: Date.parse('2026-12-08T14:30:00Z'), close: Date.parse('2026-12-08T21:00:00Z') },
  { open: Date.parse('2026-12-09T14:30:00Z'), close: Date.parse('2026-12-09T21:00:00Z') },
]

describe('assertMarketClosed', () => {
  it.each([
    [
      'the exchange is open (the recording of 8 December, 16:17 UTC)',
      '2026-12-08T16:17:52Z',
      /open until 2026-12-08T21:00:00.000Z/,
    ],
    ['the close is a minute away', '2026-12-08T20:59:00Z', /open until 2026-12-08T21:00:00.000Z/],
    [
      'the exchange opens in half an hour, too soon for a run',
      '2026-12-09T14:00:00Z',
      /opens at 2026-12-09T14:30:00.000Z.*close at 2026-12-09T21:00:00.000Z/,
    ],
  ])('refuses to record when %s, and says when to run', (_name, now, message) => {
    expect(() => {
      assertMarketClosed(at(now), false, sessions)
    }).toThrow(message)
  })

  it.each([
    ['at the close', '2026-12-08T21:00:00Z'],
    ['in the evening', '2026-12-08T23:30:00Z'],
    ['an hour and a minute before the open', '2026-12-09T13:29:00Z'],
  ])('records %s', (_name, now) => {
    expect(() => {
      assertMarketClosed(at(now), false, sessions)
    }).not.toThrow()
  })

  it.each([
    ['before the first session', '2026-12-08T10:00:00Z'],
    ['at the last close, where the calendar ends', '2026-12-09T21:00:00Z'],
    ['after the calendar', '2027-03-01T03:00:00Z'],
  ])('refuses %s, where the state would be a guess', (_name, now) => {
    expect(() => {
      assertMarketClosed(at(now), false, sessions)
    }).toThrow(/no sessions for/)
  })

  it('records an open market only when forced', () => {
    expect(() => {
      assertMarketClosed(at('2026-12-08T16:17:52Z'), true, sessions)
    }).not.toThrow()
  })
})
