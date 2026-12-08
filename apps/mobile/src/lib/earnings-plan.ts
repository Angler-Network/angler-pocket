import type { EarningsEvent, EarningsEvents } from '@angler-pocket/shared'

import { earningsNotificationId, type EarningsRecords } from './earnings-night'

type PlanInput = {
  /** The nights the app has shown and not ended, by ticker. */
  running: EarningsRecords
  found: EarningsEvents
  now: Date
  /** A backend clock that differs from the phone by more than this (ms) is a recording, as in demo mode. */
  recordedAfterMs: number
  /** The identifiers of the notifications that are shown now. */
  shown: readonly string[]
  idPrefix: string
}

type NightsPlan = {
  /** The records after this poll, if every notification in `toPresent` is shown. */
  next: EarningsRecords
  /** The tickers whose night is over. */
  ended: string[]
  toPresent: EarningsEvent[]
}

/**
 * What a poll does to the nights, from what the backend says is going on. Live, the end is the one that the backend gave.
 * A recording (demo mode) answers for a past time: its nights are replayed from now, with the time they had left at the
 * recording, so that the demo shows them.
 */
export function planNights({ running, found, now, recordedAfterMs, shown, idPrefix }: PlanInput): NightsPlan {
  const lag = now.getTime() - Date.parse(found.asOf)
  const shiftMs = Math.abs(lag) > recordedAfterMs ? lag : 0
  const endOf = (event: EarningsEvent) => new Date(Date.parse(event.endsAt) + shiftMs)
  const active = found.events.filter((event) => endOf(event) > now)
  const activeTickers = new Set(active.map((event) => event.ticker))
  const unavailable = new Set(found.unavailable)
  // A night that the backend no longer lists is over, unless the SEC could not be read: then it stays as it is.
  const ended = Object.keys(running).filter((ticker) => !activeTickers.has(ticker) && !unavailable.has(ticker))
  const next: EarningsRecords = Object.fromEntries(
    Object.entries(running).filter(([ticker]) => !ended.includes(ticker)),
  )

  const toPresent: EarningsEvent[] = []
  for (const event of active) {
    const record = running[event.ticker]
    const known = record?.releasedAt === event.releasedAt
    if (known && record.dismissed) continue
    // A night that was shown and is gone from the shade was swiped away by the user: it stays away until it ends.
    if (known && !shown.includes(earningsNotificationId(event.ticker, idPrefix))) {
      next[event.ticker] = { ...record, dismissed: true }
      continue
    }
    next[event.ticker] = {
      releasedAt: event.releasedAt,
      endsAt: endOf(event).toISOString(),
      mint: event.token.mint,
      dismissed: false,
    }
    toPresent.push(event)
  }
  return { next, ended, toPresent }
}

/**
 * Puts back the old record of each night whose notification failed to show: not shown, so not remembered as shown, and
 * the next poll must not read the missing notification as a swipe. Returns whether any failed.
 */
export function undoFailedPresents(
  next: EarningsRecords,
  running: EarningsRecords,
  toPresent: readonly EarningsEvent[],
  results: readonly PromiseSettledResult<void>[],
): boolean {
  let failed = false
  results.forEach((result, index) => {
    const event = toPresent[index]
    if (result.status === 'fulfilled' || event === undefined) return
    failed = true
    const before = running[event.ticker]
    if (before === undefined) delete next[event.ticker]
    else next[event.ticker] = before
  })
  return failed
}
