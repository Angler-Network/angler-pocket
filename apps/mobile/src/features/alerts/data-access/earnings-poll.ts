import type { AfterHoursFeed, AfterHoursItem, EarningsEvent, EarningsEvents } from '@angler-pocket/shared'

import type { ApiResult } from '@/features/api/data-access/api-client'
import {
  type EarningsRecords,
  earningsNotificationId,
  latestNewsOf,
  splitExpired,
  watchedTickers,
} from '../../../lib/earnings-night'

import type { AlertsState } from './alerts-state'

type ExpireDeps = {
  now: () => Date
  loadRecords: () => Promise<EarningsRecords>
  saveRecords: (records: EarningsRecords) => Promise<void>
  dismiss: (ids: readonly string[]) => Promise<void>
  idPrefix: string
}

export type EarningsPollDeps = ExpireDeps & {
  load: () => Promise<AlertsState>
  fetchFeed: () => Promise<ApiResult<AfterHoursFeed>>
  /** The followed tickers; rejects when storage cannot be read. */
  loadFollowed: () => Promise<readonly string[]>
  loadHeldMints: (wallet: string) => Promise<ReadonlySet<string>>
  fetchEvents: (tickers: readonly string[]) => Promise<ApiResult<EarningsEvents>>
  /** The identifiers of the notifications that are shown now; rejects when they cannot be read. */
  shownIds: () => Promise<string[]>
  /** Shows the notification of the event, or updates it in place. */
  present: (event: EarningsEvent, news: AfterHoursItem | null) => Promise<void>
  maxTickers: number
  /** A backend clock that differs from the phone by more than this (ms) is a recording, as in demo mode. */
  recordedAfterMs: number
}

export type EarningsPollOutcome = 'skipped' | 'failed' | 'done'

/**
 * Removes the nights that are over by the clock of the phone, with no request: the end does not wait for the backend or
 * for a network. Runs on every poll and when the app comes to the foreground. Returns the nights that go on.
 */
export async function expireEarningsNights(deps: ExpireDeps): Promise<EarningsRecords> {
  const { expired, running } = splitExpired(await deps.loadRecords(), deps.now())
  if (expired.length > 0) {
    await deps.dismiss(expired.map((ticker) => earningsNotificationId(ticker, deps.idPrefix)))
    await deps.saveRecords(running)
  }
  return running
}

/**
 * The earnings night of the stocks the user follows or holds: one ongoing notification per company that reported while
 * its exchange is closed, updated in place on every poll, and removed when its event is over. A notification that the user
 * swiped away stays away until the event ends. Any request that fails leaves every notification as it is: an outage must
 * not clear an earnings night that is still going on.
 */
export async function runEarningsPoll(deps: EarningsPollDeps): Promise<EarningsPollOutcome> {
  const state = await deps.load()
  if (!state.enabled) return 'skipped'
  const running = await expireEarningsNights(deps)

  let feed: ApiResult<AfterHoursFeed>
  let followed: readonly string[]
  let shown: string[]
  try {
    ;[feed, followed, shown] = await Promise.all([deps.fetchFeed(), deps.loadFollowed(), deps.shownIds()])
  } catch {
    return 'failed'
  }
  if (!feed.ok) return 'failed'
  const heldMints =
    state.wallet === null ? new Set<string>() : await deps.loadHeldMints(state.wallet).catch(() => new Set<string>())

  const tickers = watchedTickers(followed, feed.data.items, heldMints, running, deps.maxTickers)
  let found: EarningsEvents = { events: [], unavailable: [], asOf: deps.now().toISOString() }
  if (tickers.length > 0) {
    const result = await deps.fetchEvents(tickers)
    if (!result.ok) return 'failed'
    found = result.data
  }

  const now = deps.now()
  // Live, the end is the one that the backend gave. A recording (demo mode) answers for a past time: its nights are
  // replayed from now, with the time they had left at the recording, so that the demo shows them.
  const lag = now.getTime() - Date.parse(found.asOf)
  const shiftMs = Math.abs(lag) > deps.recordedAfterMs ? lag : 0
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
    if (known && !shown.includes(earningsNotificationId(event.ticker, deps.idPrefix))) {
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

  if (ended.length > 0) await deps.dismiss(ended.map((ticker) => earningsNotificationId(ticker, deps.idPrefix)))
  const results = await Promise.allSettled(
    toPresent.map((event) => deps.present(event, latestNewsOf(event.ticker, feed.data.items))),
  )
  let failed = false
  results.forEach((result, index) => {
    const event = toPresent[index]
    if (result.status === 'fulfilled' || event === undefined) return
    failed = true
    // Not shown, so not remembered as shown: the next poll must not read the missing notification as a swipe.
    const before = running[event.ticker]
    if (before === undefined) delete next[event.ticker]
    else next[event.ticker] = before
  })
  await deps.saveRecords(next)
  return failed ? 'failed' : 'done'
}
