import type { WalletActivity, WalletBuy } from '@angler-pocket/shared'

import type { ActivityState } from './activity-state'
import type { FollowedWallets } from './followed-wallets'
import { MS_PER_MINUTE } from '../../../lib/format/time-units'

export type Pending =
  | { kind: 'buy'; key: string; at: string; buy: WalletBuy }
  /** News that came out after a buy of the wallet; `at` is its publication. */
  | { kind: 'news'; key: string; at: string; buy: WalletBuy }

const buyKey = (buy: WalletBuy): string => `buy:${buy.signature}`
const newsKey = (buy: WalletBuy): string => `news:${buy.signature}:${buy.news?.id ?? ''}`

/**
 * The instant from which a followed wallet is read: a little before its last read, so a buy that the chain showed late
 * is found, but never before the user followed it or turned alerts on.
 */
export function sinceFor(
  entry: FollowedWallets[number],
  state: ActivityState,
  enabledAt: string | null,
  lookbackMinutes: number,
): Date {
  const lastRead = Date.parse(state.sinceByWallet[entry.wallet] ?? '') - lookbackMinutes * MS_PER_MINUTE
  const floor = Math.max(Date.parse(entry.followedAt), Date.parse(enabledAt ?? '') || 0)
  return new Date(Math.max(Number.isNaN(lastRead) ? 0 : lastRead, floor))
}

/**
 * The buys that the user has not been told about, and the news that came out after a buy not told about yet, newest
 * first. A buy that the user knows can still bring news later: only the news is new then.
 */
export function pendingNotifications(
  activity: WalletActivity,
  followed: FollowedWallets,
  state: ActivityState,
  enabledAt: string | null,
  lookbackMinutes: number,
): Pending[] {
  const known = new Set(state.notified)
  const since = new Map(followed.map((entry) => [entry.wallet, sinceFor(entry, state, enabledAt, lookbackMinutes)]))
  const pending: Pending[] = []
  for (const buy of activity.buys) {
    const from = since.get(buy.wallet)
    if (from === undefined || Date.parse(buy.at) < from.getTime()) continue
    if (!known.has(buyKey(buy))) pending.push({ kind: 'buy', key: buyKey(buy), at: buy.at, buy })
    if (buy.news !== null && !known.has(newsKey(buy))) {
      pending.push({ kind: 'news', key: newsKey(buy), at: buy.news.publishedAt, buy })
    }
  }
  return pending.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}

/** The earliest `since` over the followed wallets: the one request asks from there, and each buy is checked against its own wallet. */
export function requestSince(
  followed: FollowedWallets,
  state: ActivityState,
  enabledAt: string | null,
  lookbackMinutes: number,
): Date {
  const times = followed.map((entry) => sinceFor(entry, state, enabledAt, lookbackMinutes).getTime())
  return new Date(Math.min(...times))
}

/**
 * The state after a read that answered. A wallet whose transactions could not be read keeps its last read: no buy for it
 * does not mean no trade. Wallets that are no longer followed are forgotten.
 */
export function nextActivityState(
  state: ActivityState,
  followed: FollowedWallets,
  activity: WalletActivity,
  told: readonly string[],
  rememberedKeys: number,
): ActivityState {
  const unavailable = new Set(activity.unavailable)
  const sinceByWallet: ActivityState['sinceByWallet'] = {}
  for (const { wallet } of followed) {
    const last = state.sinceByWallet[wallet]
    const next = unavailable.has(wallet) ? last : activity.asOf
    if (next !== undefined) sinceByWallet[wallet] = next
  }
  return { sinceByWallet, notified: [...told, ...state.notified].slice(0, rememberedKeys) }
}
