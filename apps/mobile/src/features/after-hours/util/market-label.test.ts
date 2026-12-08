import { describe, expect, it } from 'vitest'

import {
  formatAsOf,
  formatCameOutAfterClose,
  formatMarketState,
  formatMarketStateAt,
  formatNextOpen,
  formatSinceClose,
} from './market-label'

const market = {
  exchange: 'XNAS',
  isOpen: false,
  lastCloseAt: '2026-12-04T21:00:00.000Z',
  nextOpenAt: '2026-12-07T14:30:00.000Z',
}

describe('formatNextOpen', () => {
  it('shows the weekday and the time in the given time zone', () => {
    expect(formatNextOpen(market.nextOpenAt, 'America/New_York')).toBe('Mon, 9:30 AM EST')
    expect(formatNextOpen(market.nextOpenAt, 'UTC')).toBe('Mon, 2:30 PM UTC')
  })
})

describe('formatMarketState', () => {
  it('names the next open of a closed market', () => {
    expect(formatMarketState(market, 'America/New_York')).toBe('Market closed · opens Mon, 9:30 AM EST')
  })

  it('does not name an open when the market is open', () => {
    expect(formatMarketState({ ...market, isOpen: true }, 'UTC')).toBe('Market open')
  })
})

describe('formatAsOf', () => {
  it('shows the date and the time in the given time zone', () => {
    expect(formatAsOf('2026-12-06T10:00:00.000Z', 'America/New_York')).toBe('Sun, Dec 6, 5:00 AM EST')
  })
})

describe('formatSinceClose', () => {
  it('names the weekday of the close in the given time zone', () => {
    expect(formatSinceClose(market.lastCloseAt, 'America/New_York')).toBe('On Solana since Fri close')
  })
})

describe('formatCameOutAfterClose', () => {
  it.each([
    ['America/New_York', 'Came out after the Fri close'],
    ['Asia/Tokyo', 'Came out after the Sat close'],
  ])('names the weekday of the close in %s', (timeZone, expected) => {
    expect(formatCameOutAfterClose(market.lastCloseAt, timeZone)).toBe(expected)
  })
})

describe('formatMarketStateAt', () => {
  // A widget draws a state that was computed earlier; it must not say "closed, opens Monday" on Tuesday.
  it.each([
    ['before the next open', Date.parse('2026-12-06T10:00:00.000Z'), 'Market closed · opens Mon, 9:30 AM EST'],
    ['after the next open', Date.parse('2026-12-08T10:00:00.000Z'), 'Market opened Mon, 9:30 AM EST'],
  ])('a closed market %s', (_when, nowMs, expected) => {
    expect(formatMarketStateAt(market, nowMs, 'America/New_York')).toBe(expected)
  })
})
