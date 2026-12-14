import { SMART_WALLETS_FOLLOW_MAX, solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

/** `followedAt` is when the user followed: a buy before it never alerts. */
export const followedWalletsSchema = z.array(z.object({ wallet: solanaAddressSchema, followedAt: z.iso.datetime() }))
export type FollowedWallets = z.infer<typeof followedWalletsSchema>

/** The saved list; nothing saved, or data that is not a list of followed wallets, reads as none. */
export function parseFollowedWallets(raw: string | null): FollowedWallets {
  if (raw === null) return []
  try {
    const parsed = followedWalletsSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data.slice(0, SMART_WALLETS_FOLLOW_MAX) : []
  } catch {
    return []
  }
}

export type ToggleOutcome = { kind: 'followed' | 'unfollowed' | 'full'; list: FollowedWallets }

/** Adds the wallet when it is missing, removes it when it is there; a full list refuses a new one and stays as it was. */
export function toggleWallet(list: FollowedWallets, wallet: string, now: Date): ToggleOutcome {
  if (list.some((entry) => entry.wallet === wallet)) {
    return { kind: 'unfollowed', list: list.filter((entry) => entry.wallet !== wallet) }
  }
  if (list.length >= SMART_WALLETS_FOLLOW_MAX) return { kind: 'full', list }
  return { kind: 'followed', list: [...list, { wallet, followedAt: now.toISOString() }] }
}

export function isFollowed(list: FollowedWallets, wallet: string): boolean {
  return list.some((entry) => entry.wallet === wallet)
}
