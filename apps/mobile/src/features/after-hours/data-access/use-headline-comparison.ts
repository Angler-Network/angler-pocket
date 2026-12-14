import type { VersionComparison } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { HEADLINE_COMPARISON_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'

/**
 * How two versions of a stock moved over the same window since a headline. Null while it is on its way, when the backend
 * closed the comparison and when the read failed: the screen then shows nothing, and says nothing.
 */
export function useHeadlineComparison(ticker: string, publishedAt: string): VersionComparison | null {
  const result = useQuery<VersionComparison, ApiFailure>({
    queryKey: ['headline-comparison', ticker, publishedAt],
    queryFn: async () => unwrap(await apiClient.getStockComparison(ticker, publishedAt)),
    staleTime: HEADLINE_COMPARISON_QUERY_STALE_MS,
    retry: retryApiQuery,
  })
  return result.data ?? null
}
