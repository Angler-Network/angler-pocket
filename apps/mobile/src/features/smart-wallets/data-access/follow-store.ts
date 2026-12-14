import AsyncStorage from '@react-native-async-storage/async-storage'

import { smartWallets } from '@/config'

import { type FollowedWallets, parseFollowedWallets, toggleWallet, type ToggleOutcome } from '../util/followed-wallets'

const keyOf = (address: string) => `${smartWallets.followKeyPrefix}${address}`

/** The wallets that the signed-in address follows. Rejects when storage cannot be read, so a poll does not go on blind. */
export async function readFollowedWallets(address: string): Promise<FollowedWallets> {
  return parseFollowedWallets(await AsyncStorage.getItem(keyOf(address)))
}

// Each toggle reads the saved list, so two taps in a row must not run at the same time and drop one of the wallets.
let queue: Promise<unknown> = Promise.resolve()

/** Follows or unfollows after the toggles before it are done. A full list is not saved again. */
export function toggleFollowedWallet(address: string, wallet: string): Promise<ToggleOutcome> {
  const result = queue.then(async () => {
    const outcome = toggleWallet(await readFollowedWallets(address), wallet, new Date())
    if (outcome.kind !== 'full') await AsyncStorage.setItem(keyOf(address), JSON.stringify(outcome.list))
    return outcome
  })
  queue = result.catch(() => undefined)
  return result
}
