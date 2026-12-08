import type { SwapResponse } from '@angler-pocket/shared'
import { useMutation } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { decodeTransaction } from '@/features/swap/util/decode-transaction'

/** The wallet signs the transaction of the quote and sends it; the result is the signature. */
export function useSendSwap() {
  const { signAndSendTransaction } = useMobileWallet()

  return useMutation<string, Error, SwapResponse>({
    mutationFn: async ({ minContextSlot, transaction }) =>
      String(await signAndSendTransaction(decodeTransaction(transaction), BigInt(minContextSlot))),
  })
}
