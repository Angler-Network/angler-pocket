import type { Portfolio } from '@angler-pocket/shared'
import { skipToken, useQuery } from '@tanstack/react-query'

import { PORTFOLIO_QUERY_RETRIES, PORTFOLIO_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, isRetryable, unwrap } from '@/features/api/data-access/api-client'

/** A failed refresh keeps the last good `data` next to `error`; the screen decides which to show. */
export function usePortfolio(wallet: string | null) {
  return useQuery<Portfolio, ApiFailure>({
    queryKey: ['portfolio', wallet],
    queryFn: wallet === null ? skipToken : async () => unwrap(await apiClient.getPortfolio(wallet)),
    staleTime: PORTFOLIO_QUERY_STALE_MS,
    retry: (failureCount, failure) => failureCount < PORTFOLIO_QUERY_RETRIES && isRetryable(failure.error),
  })
}
