import { transact, useMobileWallet } from '@wallet-ui/react-native-kit'
import { useMutation } from '@tanstack/react-query'

/** Tells the wallet to forget this app, then clears the local session. */
export function useWalletDisconnect() {
  const { deauthorizeSession, disconnect } = useMobileWallet()

  return useMutation({
    mutationFn: async () => {
      try {
        await transact(async (wallet) => {
          await deauthorizeSession(wallet)
        })
      } finally {
        // The wallet app may be gone or may refuse; the app still has to let go of the account.
        await disconnect()
      }
    },
  })
}
