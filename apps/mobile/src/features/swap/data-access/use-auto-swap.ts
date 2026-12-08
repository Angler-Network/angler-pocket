import { useEffect, useRef } from 'react'

import type { useSwapFlow } from '@/features/swap/data-access/use-swap-flow'

type SwapFlow = ReturnType<typeof useSwapFlow>

/**
 * For a swap that a notification button opened: ask for the quote once the amount is set, and open the wallet to sign it
 * as soon as the quote is in. Each happens once. When the wallet is cancelled or fails, or the quote fails, the screen
 * stays as it is, with the buttons of the normal flow, and nothing is tried again.
 */
export function useAutoSwap(flow: SwapFlow, enabled: boolean): void {
  const quoted = useRef(false)
  const signed = useRef(false)

  useEffect(() => {
    if (!enabled) return
    if (!quoted.current) {
      if (flow.canQuote) {
        quoted.current = true
        flow.requestQuote()
      }
      return
    }
    if (!signed.current && flow.readyToSign) {
      signed.current = true
      flow.sign()
    }
  })
}
