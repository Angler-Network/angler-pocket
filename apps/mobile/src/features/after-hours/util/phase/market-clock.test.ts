import type { MarketState } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/config', () => ({ marketClock: { timeZone: 'America/New_York', zoneLabel: 'ET' } }))

const { formatCountdown, formatLocalTime, marketHeaderText, refreshDelayMs } = await import('./market-clock')

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

describe('formatCountdown', () => {
  it.each([
    [30_000, '<1m'],
    [12 * MINUTE + 59_000, '12m'],
    [3 * HOUR + 12 * MINUTE, '3h 12m'],
    [2 * DAY + 17 * HOUR + 59 * MINUTE, '2d 17h'],
    [DAY, '1d 0h'],
  ])('%i ms reads %s', (ms, expected) => {
    expect(formatCountdown(ms)).toBe(expected)
  })
})

// Friday 4 PM EST close, Monday 9:30 AM EST open (December: no daylight saving).
const weekend: MarketState = {
  exchange: 'XNYS',
  isOpen: false,
  lastCloseAt: '2026-12-11T21:00:00.000Z',
  lastOpenAt: '2026-12-11T14:30:00.000Z',
  nextOpenAt: '2026-12-14T14:30:00.000Z',
  nextCloseAt: '2026-12-14T21:00:00.000Z',
}
const fridayNight = Date.parse('2026-12-11T21:00:00.000Z')

describe('marketHeaderText', () => {
  it('counts down to Monday on a weekend, then names the open on the exchange clock', () => {
    expect(marketHeaderText(weekend, fridayNight, 'America/New_York')).toEqual({
      isOpen: false,
      title: 'Wall Street is closed',
      label: 'opens in\u00a02d\u00a017h · Mon 9:30 AM ET',
    })
  })

  // The countdown is the same in every zone; with the time of the phone too the line wrapped twice at 393 dp.
  it('keeps one line with a countdown on a phone in another zone', () => {
    expect(marketHeaderText(weekend, fridayNight, 'Asia/Istanbul').label).toBe(
      'opens in\u00a02d\u00a017h · Mon 9:30 AM ET',
    )
  })

  it('adds the clock of the phone when there is no countdown and it reads differently', () => {
    const later = Date.parse('2026-12-14T15:00:00.000Z')
    expect(marketHeaderText(weekend, later, 'Asia/Istanbul').label).toBe('opens Mon 9:30 AM ET (5:30 PM GMT+3)')
  })

  it('counts the last hours before the open to the minute', () => {
    const early = Date.parse('2026-12-14T11:18:00.000Z')
    expect(marketHeaderText(weekend, early, 'America/New_York').label).toBe(
      'opens in\u00a03h\u00a012m · Mon 9:30 AM ET',
    )
  })

  it('drops the countdown when the open has passed (a recorded state)', () => {
    const later = Date.parse('2026-12-14T15:00:00.000Z')
    expect(marketHeaderText(weekend, later, 'America/New_York').label).toBe('opens Mon 9:30 AM ET')
  })

  it('says open with the time left and the close, without a weekday', () => {
    const open: MarketState = {
      ...weekend,
      isOpen: true,
      lastCloseAt: '2026-12-11T21:00:00.000Z',
      lastOpenAt: '2026-12-14T14:30:00.000Z',
    }
    expect(marketHeaderText(open, Date.parse('2026-12-14T17:48:00.000Z'), 'America/New_York')).toEqual({
      isOpen: true,
      title: 'Wall Street is open',
      label: 'closes in\u00a03h\u00a012m · 4:00 PM ET',
    })
  })
})

describe('formatLocalTime', () => {
  it('is null when the phone is on exchange time', () => {
    expect(formatLocalTime(weekend.nextOpenAt, 'America/New_York')).toBeNull()
  })

  it('names the weekday when the phone is already on the next day', () => {
    expect(formatLocalTime('2026-12-14T23:30:00.000Z', 'Pacific/Auckland')).toMatch(/^Tue 12:30 PM /)
  })
})

describe('refreshDelayMs', () => {
  const RETRY = 30_000

  it('waits for the open of a closed exchange', () => {
    expect(refreshDelayMs(weekend, Date.parse('2026-12-14T14:00:00.000Z'), RETRY)).toBe(30 * MINUTE)
  })

  it('retries while the payload still says closed after the open', () => {
    expect(refreshDelayMs(weekend, Date.parse('2026-12-14T14:31:00.000Z'), RETRY)).toBe(RETRY)
  })

  it('waits for the close of an open exchange, and retries once it has passed', () => {
    const open = { ...weekend, isOpen: true }
    expect(refreshDelayMs(open, Date.parse('2026-12-14T20:00:00.000Z'), RETRY)).toBe(60 * MINUTE)
    expect(refreshDelayMs(open, Date.parse('2026-12-14T21:01:00.000Z'), RETRY)).toBe(RETRY)
  })
})
