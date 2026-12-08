import type { Alert, Alerts } from '@angler-pocket/shared'

import type { ApiResult } from '@/features/api/data-access/api-client'

import type { AlertsState } from './alerts-state'

const MS_PER_MINUTE = 60_000

export type AlertsPollDeps = {
  now: () => Date
  load: () => Promise<AlertsState>
  save: (state: AlertsState) => Promise<void>
  fetchAlerts: (wallet: string, since: Date) => Promise<ApiResult<Alerts>>
  present: (alert: Alert) => Promise<void>
  /** One notification for the items beyond `maxPerPoll`. */
  presentSummary: (count: number) => Promise<void>
  limits: { overlapMinutes: number; rememberedIds: number; maxPerPoll: number }
}

export type AlertsPollOutcome = 'skipped' | 'failed' | 'done'

/** The poll asks from a little before its last check, but never from before the user turned alerts on. */
function pollSince(state: AlertsState, overlapMinutes: number): Date {
  const enabledAt = Date.parse(state.enabledAt ?? '') || 0
  const lastCheckedAt = Date.parse(state.lastCheckedAt ?? '') || 0
  return new Date(Math.max(lastCheckedAt - overlapMinutes * MS_PER_MINUTE, enabledAt))
}

/**
 * One background poll: ask the backend for news about the wallet, skip ids that already alerted, show the newest few
 * and one summary for the rest, then remember the ids and move the last check to the time the request started. A
 * failed request changes nothing, so the next poll covers the gap.
 */
export async function runAlertsPoll(deps: AlertsPollDeps): Promise<AlertsPollOutcome> {
  const state = await deps.load()
  if (!state.enabled || state.wallet === null) return 'skipped'

  const startedAt = deps.now()
  const result = await deps.fetchAlerts(state.wallet, pollSince(state, deps.limits.overlapMinutes))
  if (!result.ok) return 'failed'

  const alerted = new Set(state.alertedIds)
  // The backend answers newest first.
  const fresh = result.data.items.filter((alert) => !alerted.has(alert.id))
  const shown = fresh.slice(0, deps.limits.maxPerPoll)

  // Oldest first, so the newest ends on top of the notification list.
  for (const alert of [...shown].reverse()) await deps.present(alert)
  if (fresh.length > shown.length) await deps.presentSummary(fresh.length - shown.length)

  await deps.save({
    ...state,
    lastCheckedAt: startedAt.toISOString(),
    alertedIds: [...fresh.map((alert) => alert.id), ...state.alertedIds].slice(0, deps.limits.rememberedIds),
  })
  return 'done'
}
