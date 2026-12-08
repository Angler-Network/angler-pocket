import type { NewsFeed } from '@angler-pocket/shared'
import { skipToken, useQuery } from '@tanstack/react-query'

import { TOKEN_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryTokenQuery } from '@/features/token/data-access/token-query-retry'

/** Disabled while `mint` is null. */
export function useTokenNews(mint: string | null) {
  return useQuery<NewsFeed, ApiFailure>({
    queryKey: ['token-news', mint],
    queryFn: mint === null ? skipToken : async () => unwrap(await apiClient.getTokenNews(mint)),
    staleTime: TOKEN_QUERY_STALE_MS,
    retry: retryTokenQuery,
  })
}
