import type { Alert, Alerts } from '@angler-pocket/shared'

import type { ApiResult } from '@/features/api/data-access/api-client'

import type { AlertsState } from './alerts-state'

export type AlertsPollDeps = {
  now: () => Date
  load: () => Promise<AlertsState>
  save: (state: AlertsState) => Promise<void>
  fetchAlerts: (wallet: string, since: Date) => Promise<ApiResult<Alerts>>
  present: (alert: Alert) => Promise<void>
}

export type AlertsPollOutcome = 'skipped' | 'failed' | 'done'

/**
 * One background poll: ask the backend for news about the wallet since the last check, show each item, then move the
 * last check to the time the request started. A failed request leaves the last check alone, so the next poll retries.
 */
export async function runAlertsPoll(deps: AlertsPollDeps): Promise<AlertsPollOutcome> {
  const state = await deps.load()
  if (!state.enabled || state.wallet === null) return 'skipped'

  const startedAt = deps.now()
  const since = state.lastCheckedAt === null ? startedAt : new Date(state.lastCheckedAt)
  const result = await deps.fetchAlerts(state.wallet, since)
  if (!result.ok) return 'failed'

  // The backend answers newest first; the phone shows the oldest first so the newest ends on top.
  for (const alert of [...result.data.items].reverse()) await deps.present(alert)
  await deps.save({ ...state, lastCheckedAt: startedAt.toISOString() })
  return 'done'
}
