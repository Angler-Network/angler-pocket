import type { VersionComparison } from '@angler-pocket/shared'

import { HEADLINE_COMPARISON_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'

/**
 * How two versions of a stock moved over the same window since a headline. Null while it is on its way, when the backend
 * closed the comparison and when the read failed: the screen then shows nothing, and says nothing.
 */
export function useHeadlineComparison(ticker: string, publishedAt: string): VersionComparison | null {
  const result = useApiQuery<VersionComparison>({
    queryKey: ['headline-comparison', ticker, publishedAt],
    queryFn: async () => unwrap(await apiClient.getStockComparison(ticker, publishedAt)),
    staleTime: HEADLINE_COMPARISON_QUERY_STALE_MS,
  })
  return result.data ?? null
}
