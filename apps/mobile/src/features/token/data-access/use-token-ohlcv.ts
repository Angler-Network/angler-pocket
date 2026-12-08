import type { OhlcvCandle, OhlcvTimeframe } from '@angler-pocket/shared'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { TOKEN_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryTokenQuery } from '@/features/token/data-access/token-query-retry'

/** A failed refresh keeps the last good `data` next to `error`; the screen decides which to show. */
export function useTokenOhlcv(mint: string, timeframe: OhlcvTimeframe) {
  return useQuery<OhlcvCandle[], ApiFailure>({
    queryKey: ['ohlcv', mint, timeframe],
    queryFn: async () => unwrap(await apiClient.getOhlcv(mint, timeframe)),
    staleTime: TOKEN_QUERY_STALE_MS,
    // A chip tap keeps the old line on screen until the new timeframe arrives, instead of a spinner.
    placeholderData: keepPreviousData,
    retry: retryTokenQuery,
  })
}
