import type { AfterHoursFeed, AfterHoursItem, EarningsEvent, EarningsEvents } from '@angler-pocket/shared'

import type { ApiResult } from '@/features/api/data-access/api-client'
import { endedEarningsIds, latestNewsOf, watchedTickers } from '../../../lib/earnings-night'

import type { AlertsState } from './alerts-state'

export type EarningsPollDeps = {
  load: () => Promise<AlertsState>
  fetchFeed: () => Promise<ApiResult<AfterHoursFeed>>
  /** The followed tickers; rejects when storage cannot be read. */
  loadFollowed: () => Promise<readonly string[]>
  loadHeldMints: (wallet: string) => Promise<ReadonlySet<string>>
  fetchEvents: (tickers: readonly string[]) => Promise<ApiResult<EarningsEvents>>
  /** The identifiers of the notifications that are shown now. */
  shownIds: () => Promise<string[]>
  /** Shows the notification of the event, or updates it in place. */
  present: (event: EarningsEvent, news: AfterHoursItem | null) => Promise<void>
  dismiss: (ids: readonly string[]) => Promise<void>
  maxTickers: number
  idPrefix: string
}

export type EarningsPollOutcome = 'skipped' | 'failed' | 'done'

/**
 * The earnings night of the stocks the user follows or holds: one ongoing notification per company that reported while
 * its exchange is closed, updated in place on every poll, and removed when its event is over. Any request that fails
 * leaves every notification as it is: an outage must not clear an earnings night that is still going on.
 */
export async function runEarningsPoll(deps: EarningsPollDeps): Promise<EarningsPollOutcome> {
  const state = await deps.load()
  if (!state.enabled) return 'skipped'

  let feed: ApiResult<AfterHoursFeed>
  let followed: readonly string[]
  try {
    ;[feed, followed] = await Promise.all([deps.fetchFeed(), deps.loadFollowed()])
  } catch {
    return 'failed'
  }
  if (!feed.ok) return 'failed'
  const heldMints =
    state.wallet === null ? new Set<string>() : await deps.loadHeldMints(state.wallet).catch(() => new Set<string>())

  const tickers = watchedTickers(followed, feed.data.items, heldMints, deps.maxTickers)
  let found: EarningsEvents = { events: [], unavailable: [], asOf: new Date(0).toISOString() }
  if (tickers.length > 0) {
    const result = await deps.fetchEvents(tickers)
    if (!result.ok) return 'failed'
    found = result.data
  }

  for (const event of found.events) await deps.present(event, latestNewsOf(event.ticker, feed.data.items))
  const ended = endedEarningsIds(
    await deps.shownIds(),
    found.events.map((event) => event.ticker),
    found.unavailable,
    deps.idPrefix,
  )
  if (ended.length > 0) await deps.dismiss(ended)
  return 'done'
}
