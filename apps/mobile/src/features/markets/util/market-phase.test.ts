import type { MarketState } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/config', () => ({ marketClock: { timeZone: 'America/New_York', zoneLabel: 'ET' } }))

const { countLine, isMarketOpenAt, marketPhase, moversLabel, phaseNote } = await import('./market-phase')

const MINUTE = 60_000
const JUST_CLOSED = 30 * MINUTE
const CLOSE = Date.parse('2026-12-11T21:00:00.000Z')

const closed: MarketState = {
  exchange: 'XNYS',
  isOpen: false,
  lastCloseAt: new Date(CLOSE).toISOString(),
  lastOpenAt: '2026-12-11T14:30:00.000Z',
  nextOpenAt: '2026-12-14T14:30:00.000Z',
  nextCloseAt: '2026-12-14T21:00:00.000Z',
}
const open: MarketState = { ...closed, isOpen: true, lastCloseAt: '2026-12-10T21:00:00.000Z' }

describe('market phase', () => {
  it.each([
    { state: open, at: CLOSE - 5 * MINUTE, phase: 'open' },
    { state: closed, at: CLOSE + 3 * MINUTE, phase: 'just-closed' },
    { state: closed, at: CLOSE + JUST_CLOSED - 1, phase: 'just-closed' },
    { state: closed, at: CLOSE + JUST_CLOSED, phase: 'closed' },
    { state: closed, at: CLOSE + 24 * 60 * MINUTE, phase: 'closed' },
  ] as const)('is $phase', ({ at, phase, state }) => {
    expect(marketPhase(state, at, JUST_CLOSED)).toBe(phase)
  })

  // A screen that read the state while closed must say open once the bell has rung, before the feed is read again.
  it.each([
    { name: 'closed before the open', state: closed, at: Date.parse(closed.nextOpenAt) - MINUTE, isOpen: false },
    { name: 'closed state after the open', state: closed, at: Date.parse(closed.nextOpenAt) + MINUTE, isOpen: true },
    { name: 'closed state after the next close', state: closed, at: Date.parse(closed.nextCloseAt), isOpen: false },
    { name: 'open state before its close', state: open, at: Date.parse(open.nextCloseAt) - MINUTE, isOpen: true },
    { name: 'open state after its close', state: open, at: Date.parse(open.nextCloseAt) + MINUTE, isOpen: false },
  ])('is open at the time: $name', ({ at, isOpen, state }) => {
    expect(isMarketOpenAt(state, at)).toBe(isOpen)
  })

  it('explains the list for each state', () => {
    expect(phaseNote('open', open, CLOSE)).toBe(
      'At the close this screen switches to live after-hours prices. Follow a stock to get the alert.',
    )
    expect(phaseNote('just-closed', closed, CLOSE + 3 * MINUTE + 20_000)).toBe(
      'The bell rang 3 minutes ago. Moves show here as they happen.',
    )
    expect(phaseNote('just-closed', closed, CLOSE + 30_000)).toBe(
      'The bell rang less than a minute ago. Moves show here as they happen.',
    )
    expect(phaseNote('closed', closed, CLOSE + 5 * JUST_CLOSED)).toBeNull()
  })

  // A recording does not switch at the close: the note must not promise that it will.
  it('says that recorded data was recorded while the market was open', () => {
    expect(phaseNote('open', open, CLOSE, true)).toBe(
      'Recorded while the market was open. Follow a stock to get the alert.',
    )
  })

  it('says what the Movers order is, and leaves the open state to its own sections', () => {
    expect(moversLabel('closed', closed)).toBe('Solana price since Fri close')
    expect(moversLabel('just-closed', closed)).toBe('Deepest pools first')
    expect(moversLabel('open', open)).toBeNull()
  })

  it('counts the stocks with news: last night while open, since the close otherwise', () => {
    const rows = [{ stories: 2 }, { stories: 0 }, { stories: 1 }]
    expect(countLine('open', rows)).toBe('3 stocks on Solana · 2 with news last night')
    expect(countLine('closed', rows)).toBe('3 stocks on Solana · 2 with news')
    expect(countLine('closed', [{ stories: 0 }])).toBe('1 stock on Solana')
    expect(countLine('closed', [])).toBeNull()
  })
})
