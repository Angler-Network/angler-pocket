import type { AfterHoursFeed, AfterHoursItem, Alert, Alerts } from '@angler-pocket/shared'

import type { ApiResult } from '@/platform/api/api-client'
import { matchAfterHoursAlerts } from '../../util/notification/after-hours-alert'
import type { FeedRead } from '../../util/notification/alert-snapshot'
import { type AlertRules, ruleReason } from '../../util/alert-rules'

import type { AlertsState } from '../stores/alerts-state'
import { MS_PER_MINUTE } from '../../../../lib/format/time-units'

export type AlertsPollDeps = {
  now: () => Date
  load: () => Promise<AlertsState>
  save: (state: AlertsState) => Promise<void>
  fetchAlerts: (wallet: string, since: Date) => Promise<ApiResult<Alerts>>
  present: (alert: Alert) => Promise<void>
  /** One notification for the items beyond `maxPerPoll`. */
  presentSummary: (count: number) => Promise<void>
  limits: { overlapMinutes: number; rememberedIds: number; maxPerPoll: number }
  /** News about listed stocks that came out while their exchange was closed. */
  afterHours: {
    fetchFeed: () => Promise<ApiResult<AfterHoursFeed>>
    /** The followed tickers; rejects when storage cannot be read, so the poll does not move on without them. */
    loadFollowed: () => Promise<readonly string[]>
    /** The mints the wallet holds; rejects when they cannot be read. */
    loadHeldMints: (wallet: string) => Promise<ReadonlySet<string>>
    /** The rules the user set per stock; rejects when storage cannot be read, like the followed tickers. */
    loadRules: () => Promise<AlertRules>
    /**
     * `held` is true when the wallet holds the token of the story, so the alert can offer Sell. `reason` says why it fired
     * under the rule of the user, or is null when the stock has none. `read` is the feed the alert was made from.
     */
    present: (item: AfterHoursItem, held: boolean, reason: string | null, read: FeedRead) => Promise<void>
    /** The tickers with an earnings night under way: their news is in that notification, so no second alert. */
    loadNightTickers: () => Promise<ReadonlySet<string>>
  }
}

type AlertsPollOutcome = 'skipped' | 'failed' | 'done'

const NO_TOKEN_ALERTS: ApiResult<Alerts> = { ok: true, data: { items: [] } }

type Candidate = { id: string; publishedAt: string; show: () => Promise<void> }

/** The poll asks from a little before its last check, but never from before the user turned alerts on. */
function pollSince(state: AlertsState, overlapMinutes: number): Date {
  const enabledAt = Date.parse(state.enabledAt ?? '') || 0
  const lastCheckedAt = Date.parse(state.lastCheckedAt ?? '') || 0
  return new Date(Math.max(lastCheckedAt - overlapMinutes * MS_PER_MINUTE, enabledAt))
}

/**
 * The After Hours alerts, or null when the feed or the followed tickers could not be read. The held tokens only add to the
 * followed ones, so without a wallet, or when they cannot be read, the followed stocks still alert.
 */
async function afterHoursAlerts(
  deps: AlertsPollDeps,
  wallet: string | null,
  alerted: ReadonlySet<string>,
  since: Date,
  enabledAt: Date,
): Promise<{
  items: AfterHoursItem[]
  read: FeedRead
  silenced: string[]
  heldMints: ReadonlySet<string>
  rules: AlertRules
} | null> {
  try {
    const [feed, followed, heldMints, nights, rules] = await Promise.all([
      deps.afterHours.fetchFeed(),
      deps.afterHours.loadFollowed(),
      wallet === null ? new Set<string>() : deps.afterHours.loadHeldMints(wallet).catch(() => new Set<string>()),
      deps.afterHours.loadNightTickers().catch(() => new Set<string>()),
      deps.afterHours.loadRules(),
    ])
    if (!feed.ok) return null
    const matched = matchAfterHoursAlerts(
      feed.data.items,
      { followed: new Set(followed), heldMints, rules, notBefore: enabledAt },
      alerted,
      since,
    )
    return {
      items: matched.filter((item) => !nights.has(item.ticker)),
      read: { asOf: feed.data.asOf, items: feed.data.items },
      // Remembered like an alert that was shown, so that the story does not alert later, when the night is over.
      silenced: matched.filter((item) => nights.has(item.ticker)).map((item) => item.id),
      heldMints,
      rules,
    }
  } catch {
    return null
  }
}

/**
 * One background poll: ask the backend for news about the wallet (when there is one) and for After Hours news about the
 * stocks the user follows or holds, skip ids that already alerted, show the newest few and one summary for the rest, then remember the
 * ids. The last check moves to the time the requests started only when both answered; a failed request leaves it, so the
 * next poll covers the gap, and the remembered ids keep what was shown from repeating.
 */
export async function runAlertsPoll(deps: AlertsPollDeps): Promise<AlertsPollOutcome> {
  const state = await deps.load()
  if (!state.enabled) return 'skipped'

  const startedAt = deps.now()
  const since = pollSince(state, deps.limits.overlapMinutes)
  const alerted = new Set(state.alertedIds)
  const enabledAt = new Date(Date.parse(state.enabledAt ?? '') || 0)
  const [tokenResult, afterHours] = await Promise.all([
    // News about held tokens needs a wallet; the After Hours alerts of followed stocks do not.
    state.wallet === null ? Promise.resolve(NO_TOKEN_ALERTS) : deps.fetchAlerts(state.wallet, since),
    afterHoursAlerts(deps, state.wallet, alerted, since, enabledAt),
  ])
  if (!tokenResult.ok && afterHours === null) return 'failed'

  // A story that is both a token alert and an After Hours alert shows once, as the After Hours alert.
  const afterHoursItems = afterHours?.items ?? []
  const afterHoursIds = new Set([...afterHoursItems.map((item) => item.id), ...(afterHours?.silenced ?? [])])
  const candidates: Candidate[] = [
    ...(tokenResult.ok ? tokenResult.data.items : [])
      .filter((alert) => !alerted.has(alert.id) && !afterHoursIds.has(alert.id))
      .map((alert) => ({ id: alert.id, publishedAt: alert.publishedAt, show: () => deps.present(alert) })),
    ...(afterHours === null
      ? []
      : afterHours.items.map((item) => ({
          id: item.id,
          publishedAt: item.publishedAt,
          show: () =>
            deps.afterHours.present(
              item,
              afterHours.heldMints.has(item.token.mint),
              ruleReason(item, afterHours.rules[item.ticker]),
              afterHours.read,
            ),
        }))),
  ].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  const shown = candidates.slice(0, deps.limits.maxPerPoll)

  // Oldest first, so the newest ends on top of the notification list.
  for (const candidate of [...shown].reverse()) await candidate.show()
  if (candidates.length > shown.length) await deps.presentSummary(candidates.length - shown.length)

  await deps.save({
    ...state,
    lastCheckedAt: tokenResult.ok && afterHours !== null ? startedAt.toISOString() : state.lastCheckedAt,
    alertedIds: [
      ...candidates.map((candidate) => candidate.id),
      ...(afterHours?.silenced ?? []),
      ...state.alertedIds,
    ].slice(0, deps.limits.rememberedIds),
  })
  return tokenResult.ok && afterHours !== null ? 'done' : 'failed'
}
