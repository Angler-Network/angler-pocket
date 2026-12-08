import type { SwapResponse } from '@angler-pocket/shared'
import { useMutation } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { assertFeePayer } from '@/features/swap/util/fee-payer'
import { decodeTransaction } from '@/features/swap/util/decode-transaction'
import { FeePayerMismatchError } from '@/features/swap/util/wallet-error'

/**
 * The wallet signs the transaction of the quote and sends it; the result is the signature. The transaction comes from
 * our backend, so before the wallet sees it the app checks that it is for the connected wallet.
 */
export function useSendSwap() {
  const { account, signAndSendTransaction } = useMobileWallet()

  return useMutation<string, Error, SwapResponse>({
    mutationFn: async ({ minContextSlot, transaction }) => {
      if (account === undefined) throw new FeePayerMismatchError()
      const decoded = decodeTransaction(transaction)
      assertFeePayer(decoded, account.address)
      return String(await signAndSendTransaction(decoded, BigInt(minContextSlot)))
    },
  })
}
