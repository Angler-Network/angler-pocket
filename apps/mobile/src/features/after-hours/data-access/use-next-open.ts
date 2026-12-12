import type { NextOpen } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { STOCK_NEXT_OPEN_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'

/**
 * The estimate of the next open of a stock. Null while it loads, and when the backend has none or the read failed (an
 * older backend answers 404): the stock screen then leaves the card out and says nothing.
 */
export function useNextOpen(ticker: string): NextOpen | null {
  const result = useQuery<NextOpen, ApiFailure>({
    queryKey: ['stock-next-open', ticker],
    queryFn: async () => unwrap(await apiClient.getNextOpen(ticker)),
    staleTime: STOCK_NEXT_OPEN_QUERY_STALE_MS,
    retry: retryApiQuery,
  })
  return result.data ?? null
}
