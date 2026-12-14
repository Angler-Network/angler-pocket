import { SMART_WALLETS_FOLLOW_MAX } from '@angler-pocket/shared'

export const FOLLOW_FULL_TEXT = `You follow ${SMART_WALLETS_FOLLOW_MAX} wallets, the most there can be. Unfollow one to follow another.`

/** "Following 2 wallets" for the alerts card of Settings; null when none is followed. */
export function walletsStatus(count: number): string | null {
  if (count === 0) return null
  return `Following ${count} ${count === 1 ? 'wallet' : 'wallets'}`
}
