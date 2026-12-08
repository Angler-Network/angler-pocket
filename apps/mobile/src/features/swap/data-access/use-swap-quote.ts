import type { SwapRequest, SwapResponse } from '@angler-pocket/shared'
import { useMutation } from '@tanstack/react-query'

import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'

/** The answer, with the moment it arrived on the monotonic clock of the phone: the quote expires from that moment. */
export type TimedSwap = SwapResponse & { arrivedAt: number }

/** A quote is asked for on purpose, with the amount the user typed, and it expires: a mutation, not a cached query. */
export function useSwapQuote() {
  return useMutation<TimedSwap, ApiFailure, SwapRequest>({
    mutationFn: async (request) => ({ ...unwrap(await apiClient.postSwap(request)), arrivedAt: performance.now() }),
  })
}
