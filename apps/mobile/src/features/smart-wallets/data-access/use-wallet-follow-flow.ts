import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'

import { useConnectWallet } from '@/features/wallet/data-access/use-connect-wallet'
import { readSignedInWallet } from '@/features/wallet/data-access/signed-in-store'
import { lightHaptic } from '@/lib/haptics'

import { toggleFollowedWallet } from './follow-store'
import { followedWalletsKey, useFollowedWallets } from './use-followed-wallets'

const NOT_SIGNED_IN = 'Your wallet connected but did not sign in. Following needs the sign-in.'

/**
 * Follow and unfollow for the Wallets tab. A follow without a sign-in waits: `waiting` is the wallet that asked, the
 * sign-in sheet shows, and the follow completes once the wallet has signed in. `followedNow` is the wallet that was just
 * followed, for the sheet that offers alerts.
 */
export function useWalletFollowFlow() {
  const queryClient = useQueryClient()
  const connectWallet = useConnectWallet()
  const { address, followed } = useFollowedWallets()
  const [waiting, setWaiting] = useState<string | null>(null)
  const [signInNote, setSignInNote] = useState<string | null>(null)
  const [followedNow, setFollowedNow] = useState<string | null>(null)
  const [full, setFull] = useState(false)

  const apply = useCallback(
    async (owner: string, wallet: string) => {
      try {
        const outcome = await toggleFollowedWallet(owner, wallet)
        queryClient.setQueryData(followedWalletsKey(owner), outcome.list)
        setFull(outcome.kind === 'full')
        if (outcome.kind !== 'followed') return
        lightHaptic()
        setFollowedNow(wallet)
      } catch {
        // Storage refused the write: the star keeps showing what is saved.
      }
    },
    [queryClient],
  )

  const toggle = useCallback(
    (wallet: string) => {
      if (address !== null) return void apply(address, wallet)
      setSignInNote(null)
      setWaiting(wallet)
    },
    [address, apply],
  )

  const connect = useCallback(async () => {
    const outcome = await connectWallet()
    if (outcome !== 'signed-in') {
      setSignInNote(NOT_SIGNED_IN)
      return outcome
    }
    // The sign-in has just been saved: read it from there, the hook of the screen has not seen the new address yet.
    const owner = await readSignedInWallet()
    const wallet = waiting
    setWaiting(null)
    if (owner !== null && wallet !== null) await apply(owner, wallet)
    return outcome
  }, [apply, connectWallet, waiting])

  return {
    followed,
    full,
    signIn: waiting === null ? null : { connect, note: signInNote, close: () => setWaiting(null) },
    followedNow,
    closeFollowed: () => setFollowedNow(null),
    toggle,
  }
}
