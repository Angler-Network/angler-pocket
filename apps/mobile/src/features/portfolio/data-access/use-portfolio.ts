import { skipToken, useQuery } from '@tanstack/react-query'

import { apiClient } from '@/features/api/data-access/api'
import { PORTFOLIO_QUERY_STALE_MS } from '@/config'

/** The query resolves to an ApiResult, never throws, so the screen switches on `data` instead of an error object. */
export function usePortfolio(wallet: string | null) {
  return useQuery({
    queryKey: ['portfolio', wallet],
    queryFn: wallet === null ? skipToken : () => apiClient.getPortfolio(wallet),
    staleTime: PORTFOLIO_QUERY_STALE_MS,
  })
}
