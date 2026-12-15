import type { NewsFeed } from '@angler-pocket/shared'
import { skipToken } from '@tanstack/react-query'

import { TOKEN_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'
import { retryTokenQuery } from '@/features/after-hours/data-access/chart/token-query-retry'

/** Disabled while `mint` is null. */
export function useTokenNews(mint: string | null) {
  return useApiQuery<NewsFeed>({
    queryKey: ['token-news', mint],
    queryFn: mint === null ? skipToken : async () => unwrap(await apiClient.getTokenNews(mint)),
    staleTime: TOKEN_QUERY_STALE_MS,
    retry: retryTokenQuery,
  })
}
