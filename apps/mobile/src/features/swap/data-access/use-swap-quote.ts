import type { SwapRequest, SwapResponse } from '@angler-pocket/shared'
import { useMutation } from '@tanstack/react-query'

import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'

/** A quote is asked for on purpose, with the amount the user typed, and it expires: a mutation, not a cached query. */
export function useSwapQuote() {
  return useMutation<SwapResponse, ApiFailure, SwapRequest>({
    mutationFn: async (request) => unwrap(await apiClient.postSwap(request)),
  })
}
