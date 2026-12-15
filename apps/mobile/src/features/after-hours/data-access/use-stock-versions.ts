import type { StockVersions } from '@angler-pocket/shared'

import { STOCK_VERSIONS_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'

/**
 * Every tokenized version of a stock. `versions` is null while it is on its way and when the backend has none or the read
 * failed: the stock screen then shows no table and says nothing.
 */
export function useStockVersions(ticker: string | undefined): { versions: StockVersions | null; isLoading: boolean } {
  const result = useApiQuery<StockVersions>({
    queryKey: ['stock-versions', ticker],
    queryFn: async () => unwrap(await apiClient.getStockVersions(ticker ?? '')),
    enabled: ticker !== undefined,
    staleTime: STOCK_VERSIONS_QUERY_STALE_MS,
  })
  return { versions: result.data ?? null, isLoading: result.isPending && ticker !== undefined }
}
