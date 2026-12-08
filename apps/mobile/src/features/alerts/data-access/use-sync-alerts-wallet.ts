import { useEffect, useRef } from 'react'

import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'

import { stopAlertsPolling } from './alerts-task'
import { useAlertsState, usePatchAlertsState } from './use-alerts-state'

/**
 * Keeps the wallet that the background poll uses equal to the wallet the user has active, from any screen. When the
 * user disconnects, alerts turn off: they would otherwise go on for a wallet the user no longer uses.
 *
 * The wallet kit loads the saved account asynchronously, so "no wallet" at start means "not known yet". Only a wallet
 * that goes away while the app runs turns alerts off.
 */
export function useSyncAlertsWallet(): void {
  const { address } = useActiveWallet()
  const { data: state } = useAlertsState()
  const patch = usePatchAlertsState()
  const previous = useRef<string | null>(address)

  useEffect(() => {
    const hadWallet = previous.current !== null
    previous.current = address
    if (state === undefined || !state.enabled) return

    if (address === null) {
      if (hadWallet) void stopAlertsPolling().then(() => patch({ enabled: false, wallet: null }))
    } else if (address !== state.wallet) {
      void patch({ wallet: address })
    }
  }, [address, patch, state])
}
