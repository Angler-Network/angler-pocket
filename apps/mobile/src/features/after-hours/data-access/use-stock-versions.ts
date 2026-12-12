import type { StockVersions } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { STOCK_VERSIONS_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'

/**
 * Every tokenized version of a stock. `versions` is null while it is on its way and when the backend has none or the read
 * failed: the stock screen then shows no table and says nothing.
 */
export function useStockVersions(ticker: string | undefined): { versions: StockVersions | null; isLoading: boolean } {
  const result = useQuery<StockVersions, ApiFailure>({
    queryKey: ['stock-versions', ticker],
    queryFn: async () => unwrap(await apiClient.getStockVersions(ticker ?? '')),
    enabled: ticker !== undefined,
    staleTime: STOCK_VERSIONS_QUERY_STALE_MS,
    retry: retryApiQuery,
  })
  return { versions: result.data ?? null, isLoading: result.isPending && ticker !== undefined }
}
