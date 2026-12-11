import { describe, expect, it, vi } from 'vitest'

vi.mock('@/config', () => ({ marketClock: { timeZone: 'America/New_York', zoneLabel: 'ET' } }))

const { formatSinceCloseLabel, formatStoryMoves, formatStoryWhen } = await import('./news-line')

// Friday 4 PM EST is Friday 9 PM UTC; a phone east of UTC+3 reads it as Saturday, the label must not.
const CLOSE = '2026-12-11T21:00:00.000Z'
const market = { exchange: 'XNYS', isOpen: false, lastCloseAt: CLOSE, nextOpenAt: '2026-12-14T14:30:00.000Z' }
const token = { priceUsd: 127.68 }

describe('story lines', () => {
  it('names the close by the weekday of the exchange', () => {
    expect(formatSinceCloseLabel(CLOSE)).toBe('Since Fri close')
  })

  it('writes the price and both moves on one line', () => {
    expect(formatStoryMoves({ market, token, moveSinceLastClosePct: -0.04, moveSincePublishPct: -1.4 } as never)).toBe(
      '$127.68 · -0.04% since Fri close · -1.40% since this story',
    )
  })

  it('leaves out a move the feed does not know and writes a zero move without a sign', () => {
    expect(formatStoryMoves({ market, token, moveSinceLastClosePct: 0, moveSincePublishPct: null } as never)).toBe(
      '$127.68 · 0.00% since Fri close',
    )
  })

  it('says when an after hours story came out', () => {
    expect(formatStoryWhen({ closedAtPublish: true, publishedAt: '2026-12-12T08:00:00.000Z' })).toBe(
      'After hours · Sat',
    )
  })
})
