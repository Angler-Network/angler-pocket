import { useEffect, useRef } from 'react'

import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'

import { useAlertsState, usePatchAlertsState } from './use-alerts-state'

/**
 * Keeps the wallet that the background poll uses equal to the wallet the user has connected, from any screen; a sample on screen never becomes the alerts wallet. When the user
 * disconnects, the poll goes on for the followed stocks and stops asking about tokens of a wallet the user no longer uses.
 *
 * The wallet kit loads the saved account asynchronously, so "no wallet" at start means "not known yet". Only a wallet
 * that goes away while the app runs is dropped.
 */
export function useSyncAlertsWallet(): void {
  const { connectedAddress: address } = useActiveWallet()
  const { data: state } = useAlertsState()
  const patch = usePatchAlertsState()
  const previous = useRef<string | null>(address)

  useEffect(() => {
    const hadWallet = previous.current !== null
    previous.current = address
    if (state === undefined || !state.enabled) return

    if (address === null) {
      if (hadWallet && state.wallet !== null) void patch({ wallet: null })
    } else if (address !== state.wallet) {
      void patch({ wallet: address })
    }
  }, [address, patch, state])
}
