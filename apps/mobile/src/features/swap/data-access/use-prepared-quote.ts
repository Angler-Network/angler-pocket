import { useEffect, useRef } from 'react'

import type { useSwapFlow } from '@/features/swap/data-access/use-swap-flow'

/**
 * For a swap that a notification button opened: ask for the quote once, as soon as the amount is set. The wallet is never
 * opened from here: the user sees the amount, the quote and the price impact first, and signs with one tap on the
 * confirm button.
 */
export function usePreparedQuote(
  flow: Pick<ReturnType<typeof useSwapFlow>, 'canQuote' | 'requestQuote'>,
  enabled: boolean,
): void {
  const asked = useRef(false)

  useEffect(() => {
    if (!enabled || asked.current || !flow.canQuote) return
    asked.current = true
    flow.requestQuote()
  })
}
