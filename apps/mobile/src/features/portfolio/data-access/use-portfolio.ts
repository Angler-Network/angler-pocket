import type { Portfolio } from '@angler-pocket/shared'
import { skipToken, useQuery } from '@tanstack/react-query'

import { PORTFOLIO_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/platform/api/api'
import { type ApiFailure, unwrap } from '@/platform/api/api-client'
import { retryApiQuery } from '@/platform/api/retry-api-query'

/** A failed refresh keeps the last good `data` next to `error`; the screen decides which to show. */
export function usePortfolio(wallet: string | null) {
  return useQuery<Portfolio, ApiFailure>({
    queryKey: ['portfolio', wallet],
    queryFn: wallet === null ? skipToken : async () => unwrap(await apiClient.getPortfolio(wallet)),
    staleTime: PORTFOLIO_QUERY_STALE_MS,
    retry: retryApiQuery,
  })
}
