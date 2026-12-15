import { describe, expect, it, vi } from 'vitest'

vi.mock('@/config', () => ({ marketClock: { timeZone: 'America/New_York', zoneLabel: 'ET' } }))

const { formatSinceCloseLabel } = await import('./market-clock')
const { formatStoryMoves, formatStoryWhen } = await import('./news-line')

const CLOSE = '2026-12-11T21:00:00.000Z'
// 9 PM New York on Friday is already Saturday 02:00 in UTC: a weekday read in the zone of the device says Sat.
const FRIDAY_NIGHT_NY = '2026-12-12T02:00:00.000Z'
const market = {
  exchange: 'XNYS',
  isOpen: false,
  lastCloseAt: CLOSE,
  lastOpenAt: '2026-12-11T14:30:00.000Z',
  nextOpenAt: '2026-12-14T14:30:00.000Z',
  nextCloseAt: '2026-12-14T21:00:00.000Z',
}
const token = { priceUsd: 127.68 }

describe('story lines', () => {
  it('names the close by the weekday of the exchange, not of the device', () => {
    expect(formatSinceCloseLabel(CLOSE)).toBe('Solana price since Fri close')
    expect(formatSinceCloseLabel(FRIDAY_NIGHT_NY)).toBe('Solana price since Fri close')
  })

  it('writes the close, the price now and the move, then the move since the story', () => {
    expect(
      formatStoryMoves(
        {
          market,
          priceAtLastCloseUsd: 131.87,
          token,
          moveSinceLastClosePct: -3.07,
          moveSincePublishPct: -1.4,
        } as never,
        'closed',
      ),
    ).toEqual(['On Solana: Fri close $131.87 · now $127.68 · −3.07%', '−1.40% since this story'])
  })

  it.each([
    // Just after the bell the move since the close has nothing in it: it is not written.
    { phase: 'just-closed', first: 'On Solana: Fri close $131.87 · now $127.68 · Today −1.20%' },
    // While the exchange is open the stock is read against the bell and the session, not against last night's close.
    { phase: 'open', first: 'By the open +6.80% · Today −1.20%' },
  ] as const)('writes the first line of a story for the $phase state', ({ first, phase }) => {
    expect(
      formatStoryMoves(
        {
          market,
          priceAtLastCloseUsd: 131.87,
          token,
          moveSinceLastClosePct: -3.07,
          moveToOpenPct: 6.8,
          moveSessionPct: -1.2,
          moveSincePublishPct: -1.4,
        } as never,
        phase,
      ),
    ).toEqual([first, '−1.40% since this story'])
  })

  it('leaves out a move the feed does not know and writes a zero move without a sign', () => {
    expect(
      formatStoryMoves(
        {
          market,
          priceAtLastCloseUsd: 127.68,
          token,
          moveSinceLastClosePct: 0,
          moveSincePublishPct: null,
        } as never,
        'closed',
      ),
    ).toEqual(['On Solana: Fri close $127.68 · now $127.68 · 0.00%'])
  })

  it('says when an after hours story came out', () => {
    const story = { closedAtPublish: true, source: null }
    expect(formatStoryWhen({ ...story, publishedAt: '2026-12-12T08:00:00.000Z' })).toBe('After hours · Sat')
    expect(formatStoryWhen({ ...story, publishedAt: FRIDAY_NIGHT_NY })).toBe('After hours · Fri')
    expect(formatStoryWhen({ ...story, publishedAt: FRIDAY_NIGHT_NY, source: 'Reuters' })).toBe(
      'After hours · Fri · Reuters',
    )
  })
})
