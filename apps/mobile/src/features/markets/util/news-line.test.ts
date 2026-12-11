import { describe, expect, it, vi } from 'vitest'

vi.mock('@/config', () => ({ marketClock: { timeZone: 'America/New_York', zoneLabel: 'ET' } }))

const { formatSinceCloseLabel, formatStoryMoves, formatStoryWhen } = await import('./news-line')

const CLOSE = '2026-12-11T21:00:00.000Z'
// 9 PM New York on Friday is already Saturday 02:00 in UTC: a weekday read in the zone of the device says Sat.
const FRIDAY_NIGHT_NY = '2026-12-12T02:00:00.000Z'
const market = { exchange: 'XNYS', isOpen: false, lastCloseAt: CLOSE, nextOpenAt: '2026-12-14T14:30:00.000Z' }
const token = { priceUsd: 127.68 }

describe('story lines', () => {
  it('names the close by the weekday of the exchange, not of the device', () => {
    expect(formatSinceCloseLabel(CLOSE)).toBe('Since Fri close')
    expect(formatSinceCloseLabel(FRIDAY_NIGHT_NY)).toBe('Since Fri close')
  })

  it('writes the close, the price now and the move, then the move since the story', () => {
    expect(
      formatStoryMoves({
        market,
        priceAtLastCloseUsd: 131.87,
        token,
        moveSinceLastClosePct: -3.07,
        moveSincePublishPct: -1.4,
      } as never),
    ).toEqual(['Closed Fri at $131.87 · now $127.68 · -3.07%', '-1.40% since this story'])
  })

  it('leaves out a move the feed does not know and writes a zero move without a sign', () => {
    expect(
      formatStoryMoves({
        market,
        priceAtLastCloseUsd: 127.68,
        token,
        moveSinceLastClosePct: 0,
        moveSincePublishPct: null,
      } as never),
    ).toEqual(['Closed Fri at $127.68 · now $127.68 · 0.00%'])
  })

  it('says when an after hours story came out', () => {
    expect(formatStoryWhen({ closedAtPublish: true, publishedAt: '2026-12-12T08:00:00.000Z' })).toBe(
      'After hours · Sat',
    )
    expect(formatStoryWhen({ closedAtPublish: true, publishedAt: FRIDAY_NIGHT_NY })).toBe('After hours · Fri')
  })
})
