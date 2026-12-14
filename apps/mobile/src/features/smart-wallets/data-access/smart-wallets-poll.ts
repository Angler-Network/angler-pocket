import type { WalletActivity, WalletBuy } from '@angler-pocket/shared'

import type { ApiResult } from '@/features/api/data-access/api-client'

import { nextActivityState, type Pending, pendingNotifications, requestSince } from '../util/activity-plan'
import type { ActivityState } from '../util/activity-state'
import type { FollowedWallets } from '../util/followed-wallets'

export type SmartWalletsPollDeps = {
  /** The alerts switch, the wallet the background task polls for, and when alerts were turned on. */
  loadAlerts: () => Promise<{ enabled: boolean; wallet: string | null; enabledAt: string | null }>
  loadSignedInWallet: () => Promise<string | null>
  notificationsAllowed: () => Promise<boolean>
  /** Rejects when storage cannot be read. */
  loadFollowed: (address: string) => Promise<FollowedWallets>
  fetchActivity: (wallets: readonly string[], since: Date) => Promise<ApiResult<WalletActivity>>
  loadState: () => Promise<ActivityState>
  saveState: (state: ActivityState) => Promise<void>
  presentBuy: (buy: WalletBuy) => Promise<void>
  presentNews: (buy: WalletBuy) => Promise<void>
  /** One notification for the items beyond `maxPerPoll`. */
  presentSummary: (count: number) => Promise<void>
  limits: { lookbackMinutes: number; rememberedKeys: number; maxPerPoll: number }
}

export type SmartWalletsPollOutcome = 'skipped' | 'failed' | 'done'

const show = (deps: SmartWalletsPollDeps, entry: Pending) =>
  entry.kind === 'buy' ? deps.presentBuy(entry.buy) : deps.presentNews(entry.buy)

/**
 * One background poll for the wallets that the signed-in address follows: ask the backend for their buys, tell the user
 * about the new ones (and about news that came out after a buy), then remember what was told and where each wallet was
 * read up to. It runs only when alerts are on, the notifications are allowed and the wallet of the poll is the one that
 * signed in. A failed read changes nothing, so the next poll covers the gap.
 */
export async function runSmartWalletsPoll(deps: SmartWalletsPollDeps): Promise<SmartWalletsPollOutcome> {
  const alerts = await deps.loadAlerts()
  if (!alerts.enabled || alerts.wallet === null) return 'skipped'
  if ((await deps.loadSignedInWallet()) !== alerts.wallet || !(await deps.notificationsAllowed())) return 'skipped'
  const followed = await deps.loadFollowed(alerts.wallet)
  if (followed.length === 0) return 'skipped'

  const state = await deps.loadState()
  const { lookbackMinutes, maxPerPoll, rememberedKeys } = deps.limits
  const since = requestSince(followed, state, alerts.enabledAt, lookbackMinutes)
  const result = await deps.fetchActivity(
    followed.map((entry) => entry.wallet),
    since,
  )
  if (!result.ok) return 'failed'

  const pending = pendingNotifications(result.data, followed, state, alerts.enabledAt, lookbackMinutes)
  const shown = pending.slice(0, maxPerPoll)
  // Oldest first, so the newest ends on top of the notification list.
  for (const entry of [...shown].reverse()) await show(deps, entry)
  if (pending.length > shown.length) await deps.presentSummary(pending.length - shown.length)

  await deps.saveState(
    nextActivityState(
      state,
      followed,
      result.data,
      pending.map((entry) => entry.key),
      rememberedKeys,
    ),
  )
  return 'done'
}
