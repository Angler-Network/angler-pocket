import type { AfterHoursFeed, AfterHoursItem, EarningsEvent, EarningsEvents } from '@angler-pocket/shared'

import type { ApiResult } from '@/platform/api/api-client'
import {
  type EarningsRecords,
  earningsNotificationId,
  latestNewsOf,
  splitExpired,
  watchedTickers,
} from '../../util/notification/earnings-night'
import { planNights, undoFailedPresents } from '../../util/notification/earnings-plan'

import type { AlertsState } from '../stores/alerts-state'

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

type EarningsPollOutcome = 'skipped' | 'failed' | 'done'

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

  const { next, ended, toPresent } = planNights({
    running,
    found,
    now: deps.now(),
    recordedAfterMs: deps.recordedAfterMs,
    shown,
    idPrefix: deps.idPrefix,
  })
  if (ended.length > 0) await deps.dismiss(ended.map((ticker) => earningsNotificationId(ticker, deps.idPrefix)))
  const results = await Promise.allSettled(
    toPresent.map((event) => deps.present(event, latestNewsOf(event.ticker, feed.data.items))),
  )
  const failed = undoFailedPresents(next, running, toPresent, results)
  await deps.saveRecords(next)
  return failed ? 'failed' : 'done'
}
