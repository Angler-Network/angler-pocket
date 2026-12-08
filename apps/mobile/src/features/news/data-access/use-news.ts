import type { NewsFeed } from '@angler-pocket/shared'
import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query'

import { NEWS_FEED_LIMIT, NEWS_QUERY_STALE_MS, QUERY_RETRIES } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, isRetryableFailure, unwrap } from '@/features/api/data-access/api-client'

/** Disabled while there are no mints; a failed refresh keeps the last feed next to `error`. The mints must be sorted. */
export function useNews(mints: readonly string[]) {
  return useQuery<NewsFeed, ApiFailure>({
    queryKey: ['news', mints],
    queryFn: mints.length === 0 ? skipToken : async () => unwrap(await apiClient.getNews(mints, NEWS_FEED_LIMIT)),
    staleTime: NEWS_QUERY_STALE_MS,
    // A wallet whose held tokens change keeps the old feed on screen while the new one loads.
    placeholderData: keepPreviousData,
    retry: (failureCount, failure) => failureCount < QUERY_RETRIES && isRetryableFailure(failure),
  })
}
