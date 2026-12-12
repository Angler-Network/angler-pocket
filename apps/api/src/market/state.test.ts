import { describe, expect, it } from 'vitest'

import { loadSessions, MIN_COVERAGE_DAYS, parseSessions } from './sessions'
import { createMarketState, loadMarketState, MarketCalendarRangeError } from './state'

const file = loadSessions()
const marketState = createMarketState(file)
const at = (iso: string) => new Date(iso)

describe('marketState', () => {
  it('is open in a regular session and names the previous close and the next open', () => {
    expect(marketState('XNYS', at('2026-12-08T15:00:00Z'))).toEqual({
      open: true,
      lastClose: at('2026-12-07T21:00:00Z'),
      lastOpen: at('2026-12-08T14:30:00Z'),
      nextOpen: at('2026-12-09T14:30:00Z'),
      nextClose: at('2026-12-08T21:00:00Z'),
    })
  })

  it('follows daylight saving time from the calendar, not from a fixed offset', () => {
    expect(marketState('XNYS', at('2027-07-06T13:29:00Z')).open).toBe(false)
    expect(marketState('XNYS', at('2027-07-06T13:30:00Z')).open).toBe(true)
    expect(marketState('XNYS', at('2027-07-06T19:59:00Z')).open).toBe(true)
    expect(marketState('XNYS', at('2027-07-06T20:00:00Z')).open).toBe(false)
  })

  it('is closed on a weekend and reopens on Monday', () => {
    expect(marketState('XNYS', at('2026-12-05T15:00:00Z'))).toEqual({
      open: false,
      lastClose: at('2026-12-04T21:00:00Z'),
      lastOpen: at('2026-12-04T14:30:00Z'),
      nextOpen: at('2026-12-07T14:30:00Z'),
      nextClose: at('2026-12-07T21:00:00Z'),
    })
  })

  it('is closed on 25 December and skips to the next session', () => {
    expect(marketState('XNYS', at('2026-12-25T15:00:00Z'))).toEqual({
      open: false,
      lastClose: at('2026-12-24T18:00:00Z'),
      lastOpen: at('2026-12-24T14:30:00Z'),
      nextOpen: at('2026-12-28T14:30:00Z'),
      nextClose: at('2026-12-28T21:00:00Z'),
    })
  })

  it('closes early on 24 December at 18:00 UTC', () => {
    expect(marketState('XNYS', at('2026-12-24T17:59:00Z')).open).toBe(true)
    expect(marketState('XNYS', at('2026-12-24T18:00:00Z')).open).toBe(false)
    expect(marketState('XNYS', at('2026-12-24T19:00:00Z')).lastClose).toEqual(at('2026-12-24T18:00:00Z'))
  })

  it('is closed overnight, after the close and before the open', () => {
    expect(marketState('XNYS', at('2026-12-08T22:00:00Z')).open).toBe(false)
    expect(marketState('XNYS', at('2026-12-09T08:00:00Z')).lastClose).toEqual(at('2026-12-08T21:00:00Z'))
  })

  it('refuses a time outside the generated sessions instead of guessing', () => {
    expect(() => marketState('XNYS', at('2026-11-01T15:00:00Z'))).toThrow(MarketCalendarRangeError)
    expect(() => marketState('XNYS', at('2030-01-01T15:00:00Z'))).toThrow(MarketCalendarRangeError)
  })
})

describe('sessions file', () => {
  const DAY_MS = 86_400_000

  it('covers at least 30 more days; regenerate the file when this fails', () => {
    const lastClose = file.exchanges.XNYS.at(-1)?.close ?? 0
    expect((lastClose - Date.now()) / DAY_MS).toBeGreaterThan(MIN_COVERAGE_DAYS)
  })

  it('fails the start of the API when the sessions end within the minimum coverage', () => {
    const lastClose = file.exchanges.XNYS.at(-1)?.close ?? 0
    expect(() => loadMarketState(() => lastClose - (MIN_COVERAGE_DAYS - 1) * DAY_MS)).toThrow('regenerate')
    expect(() => loadMarketState(() => lastClose - (MIN_COVERAGE_DAYS + 1) * DAY_MS)).not.toThrow()
  })

  it('has the history that the last close of recent news needs', () => {
    const first = file.exchanges.XNYS[0]?.open ?? Infinity
    expect(first).toBeLessThan(Date.parse(file.generatedAt) - 25 * DAY_MS)
  })

  it('rejects sessions that overlap or run backwards', () => {
    const rows = [
      ['2026-12-07T14:30:00Z', '2026-12-07T21:00:00Z'],
      ['2026-12-07T20:00:00Z', '2026-12-08T21:00:00Z'],
    ]
    const raw = { source: 'test', generatedAt: '2026-12-08T00:00:00Z', exchanges: { XNYS: rows } }
    expect(() => parseSessions(raw)).toThrow()
  })
})
