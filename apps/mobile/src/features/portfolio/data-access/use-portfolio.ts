import type { Portfolio } from '@angler-pocket/shared'
import { skipToken } from '@tanstack/react-query'

import { PORTFOLIO_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'

/** A failed refresh keeps the last good `data` next to `error`; the screen decides which to show. */
export function usePortfolio(wallet: string | null) {
  return useApiQuery<Portfolio>({
    queryKey: ['portfolio', wallet],
    queryFn: wallet === null ? skipToken : async () => unwrap(await apiClient.getPortfolio(wallet)),
    staleTime: PORTFOLIO_QUERY_STALE_MS,
  })
}
