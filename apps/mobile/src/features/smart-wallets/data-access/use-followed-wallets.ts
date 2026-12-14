import { useQuery } from '@tanstack/react-query'

import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { useSignedIn } from '@/features/wallet/data-access/use-signed-in'

import type { FollowedWallets } from '../util/followed-wallets'
import { readFollowedWallets } from './follow-store'

export const followedWalletsKey = (address: string | null) => ['followed-wallets', address] as const

const NONE: FollowedWallets = []

/** The address that signed in, or null: wallets are followed for it alone, and the background poll asks for it. */
function useSignedInAddress(): string | null {
  const { connectedAddress } = useActiveWallet()
  const { signedIn } = useSignedIn()
  return signedIn ? connectedAddress : null
}

/** The wallets that the signed-in address follows, kept on the phone. None while no one has signed in. */
export function useFollowedWallets() {
  const address = useSignedInAddress()
  const { data } = useQuery({
    queryKey: followedWalletsKey(address),
    // A storage that cannot be read shows as none: the star must not wait for storage for good.
    queryFn: () => (address === null ? NONE : readFollowedWallets(address).catch(() => NONE)),
    staleTime: Infinity,
  })
  return { address, followed: data ?? NONE, loaded: data !== undefined }
}
