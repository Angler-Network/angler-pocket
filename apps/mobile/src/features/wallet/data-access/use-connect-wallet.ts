import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useCallback } from 'react'

import { signIn as signInConfig } from '@/config'
import { appCluster } from '@/features/wallet/data-access/app-cluster'
import { useSignedIn } from '@/features/wallet/data-access/use-signed-in'
import { isConnectCancelled } from '@/features/wallet/util/connect-failure'
import { createSignInSession } from '@/features/wallet/util/create-sign-in-session'
import { executeWalletSignIn } from '@/features/wallet/util/execute-wallet-sign-in'

export type ConnectOutcome = 'signed-in' | 'connected'

/**
 * Connects the wallet and signs in with one wallet sheet: the authorize request carries the Sign-In With Solana payload.
 * A wallet that rejects the payload still connects, without the sign-in. A declined sheet throws, for the caller to say so.
 */
export function useConnectWallet(): () => Promise<ConnectOutcome> {
  const { connect, signIn } = useMobileWallet()
  const { clearSignedIn, markSignedIn } = useSignedIn()

  return useCallback(async () => {
    try {
      const output = await executeWalletSignIn({
        cluster: appCluster.id,
        session: createSignInSession(),
        signIn,
        statement: signInConfig.statement,
      })
      await markSignedIn(output.account.address.toString())
      return 'signed-in'
    } catch (error) {
      if (isConnectCancelled(error)) throw error
      await connect()
      await clearSignedIn()
      return 'connected'
    }
  }, [clearSignedIn, connect, markSignedIn, signIn])
}
