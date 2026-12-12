import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useCallback } from 'react'

import { signIn as signInConfig } from '@/config'
import { appCluster } from '@/features/wallet/data-access/app-cluster'
import { useSignedIn } from '@/features/wallet/data-access/use-signed-in'
import { isConnectCancelled } from '@/features/wallet/util/connect-failure'
import { createSignInPayload } from '@/features/wallet/util/create-sign-in-payload'
import { createSignInSession } from '@/features/wallet/util/create-sign-in-session'
import { verifyWalletSignIn } from '@/features/wallet/util/execute-wallet-sign-in'

export type ConnectOutcome = 'signed-in' | 'connected'

/**
 * Connects the wallet and signs in with one wallet sheet: the authorize request carries the Sign-In With Solana payload.
 * A wallet that rejects the payload still connects, without the sign-in. A declined sheet throws, for the caller to say so.
 * An answer that fails verification is an error, not a fallback: the wallet is let go and the error is thrown.
 */
export function useConnectWallet(): () => Promise<ConnectOutcome> {
  const { connect, disconnect, signIn } = useMobileWallet()
  const { clearSignedIn, markSignedIn } = useSignedIn()

  return useCallback(async () => {
    const session = createSignInSession()
    let answer
    try {
      answer = await signIn(createSignInPayload({ cluster: appCluster.id, session, statement: signInConfig.statement }))
    } catch (error) {
      if (isConnectCancelled(error)) throw error
      await connect()
      await clearSignedIn()
      return 'connected'
    }

    try {
      const output = await verifyWalletSignIn(answer, session)
      await markSignedIn(output.account.address.toString())
      return 'signed-in'
    } catch (error) {
      await disconnect()
      await clearSignedIn()
      throw error
    }
  }, [clearSignedIn, connect, disconnect, markSignedIn, signIn])
}
