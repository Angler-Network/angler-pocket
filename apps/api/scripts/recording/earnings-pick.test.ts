import { describe, expect, it } from 'vitest'

import { pickEarningsMoment, type EarningsCandidate } from './earnings-pick'

const HOUR = 3_600_000
// Tuesday 8 December 2026: the exchange closed at 21:00 UTC and opens at 14:30 UTC the next day.
const close = Date.parse('2026-12-08T21:00:00Z')
const nextOpen = Date.parse('2026-12-09T14:30:00Z')
const candidate = (ticker: string, acceptedAt: number, open = nextOpen): EarningsCandidate => ({
  ticker,
  acceptedAt,
  nextOpen: open,
})
const lastWeek = Date.parse('2026-12-01T21:10:00Z')
const lastWeekOpen = Date.parse('2026-12-02T14:30:00Z')

describe('pickEarningsMoment', () => {
  const night = close + 2 * HOUR
  const tonight = candidate('MRVL', close + 10 * 60_000)
  const alsoTonight = candidate('CRDO', close + 30 * 60_000)
  const old = candidate('NNE', lastWeek, lastWeekOpen)
  const moves = (table: Record<string, number | null>) => (c: EarningsCandidate) =>
    Promise.resolve(table[c.ticker] ?? null)

  it('shows an event that is under way at the time of the recording, at that time, with the others that have a price', async () => {
    const pick = await pickEarningsMoment(
      [old, alsoTonight, tonight],
      night,
      HOUR,
      moves({ MRVL: -3.4, CRDO: 1.2, NNE: 5 }),
    )
    expect(pick.underWay).toBe(true)
    expect(pick.asOf.getTime()).toBe(night)
    // The newest release first; the one from last week has ended and is not an event of tonight.
    expect(pick.events.map((c) => c.ticker)).toEqual(['CRDO', 'MRVL'])
  })

  it.each([
    ['has no price', { CRDO: null, MRVL: -3.4 }],
    ['did not move', { CRDO: 0, MRVL: -3.4 }],
  ])('skips the newest event of tonight when its token %s, and keeps the next one', async (_name, table) => {
    const pick = await pickEarningsMoment([alsoTonight, tonight], night, HOUR, moves(table))
    expect(pick.events.map((c) => c.ticker)).toEqual(['MRVL'])
  })

  it('falls back to the newest release of the last days, replayed an hour after it, when nobody reported since the close', async () => {
    const pick = await pickEarningsMoment([old], night, HOUR, moves({ NNE: 5 }))
    expect(pick.underWay).toBe(false)
    expect(pick.asOf.getTime()).toBe(lastWeek + HOUR)
  })

  // Each read is a call to Coingecko: a candidate is asked about once for a time, however often the pick looks at it.
  it('reads the move of a candidate once for a time', async () => {
    const asked: string[] = []
    await pickEarningsMoment([alsoTonight, tonight], night, HOUR, (c, at) => {
      asked.push(`${c.ticker}@${at.getTime()}`)
      return Promise.resolve(1)
    })
    expect(asked.sort()).toEqual([`CRDO@${night}`, `MRVL@${night}`])
  })

  it('takes the newest release whose token has a price when none moved, and says it is not under way', async () => {
    const pick = await pickEarningsMoment([tonight, old], night, HOUR, moves({ MRVL: 0, NNE: 0 }))
    expect(pick.underWay).toBe(false)
    expect(pick.chosen.ticker).toBe('MRVL')
  })

  it('fails and names the releases when no token has a price', async () => {
    await expect(pickEarningsMoment([tonight, old], night, HOUR, moves({}))).rejects.toThrow(/MRVL.*no price.*NNE/)
  })
})
