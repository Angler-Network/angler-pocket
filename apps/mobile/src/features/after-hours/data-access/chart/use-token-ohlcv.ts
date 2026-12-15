import type { OhlcvCandle, OhlcvTimeframe } from '@angler-pocket/shared'
import { keepPreviousData } from '@tanstack/react-query'

import { TOKEN_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'
import { retryTokenQuery } from '@/features/after-hours/data-access/chart/token-query-retry'

/** A failed refresh keeps the last good `data` next to `error`; the screen decides which to show. */
export function useTokenOhlcv(mint: string, timeframe: OhlcvTimeframe) {
  return useApiQuery<OhlcvCandle[]>({
    queryKey: ['ohlcv', mint, timeframe],
    queryFn: async () => unwrap(await apiClient.getOhlcv(mint, timeframe)),
    staleTime: TOKEN_QUERY_STALE_MS,
    // A chip tap keeps the old line on screen until the new timeframe arrives, instead of a spinner.
    placeholderData: keepPreviousData,
    retry: retryTokenQuery,
  })
}
