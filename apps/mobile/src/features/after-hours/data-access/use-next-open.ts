import type { NextOpen } from '@angler-pocket/shared'

import { STOCK_NEXT_OPEN_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'

/**
 * The estimate of the next open of a stock. Null while it loads, and when the backend has none or the read failed (an
 * older backend answers 404): the stock screen then leaves the card out and says nothing.
 */
export function useNextOpen(ticker: string): NextOpen | null {
  const result = useApiQuery<NextOpen>({
    queryKey: ['stock-next-open', ticker],
    queryFn: async () => unwrap(await apiClient.getNextOpen(ticker)),
    staleTime: STOCK_NEXT_OPEN_QUERY_STALE_MS,
  })
  return result.data ?? null
}
