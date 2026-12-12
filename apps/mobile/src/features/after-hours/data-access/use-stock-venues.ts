import type { StockVenues } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { STOCK_VENUES_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'

/**
 * Where a stock trades now. `venues` is null when the backend has none (demo mode, a key without the RWA data, a stock that
 * is not listed) and when the read failed: the stock screen then leaves the list out and says nothing.
 */
export function useStockVenues(ticker: string): { venues: StockVenues | null; isLoading: boolean } {
  const result = useQuery<StockVenues | null, ApiFailure>({
    queryKey: ['stock-venues', ticker],
    queryFn: async () => unwrap(await apiClient.getStockVenues(ticker)).venues,
    staleTime: STOCK_VENUES_QUERY_STALE_MS,
    retry: retryApiQuery,
  })
  return { venues: result.data ?? null, isLoading: result.isPending }
}
