import type { AfterHoursFeed } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { AFTER_HOURS_QUERY_STALE_MS, QUERY_RETRIES } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, isRetryableFailure, unwrap } from '@/features/api/data-access/api-client'

/** A failed refresh keeps the last feed in `data` next to `error`; the screen decides which to show. */
export function useAfterHours() {
  return useQuery<AfterHoursFeed, ApiFailure>({
    queryKey: ['after-hours'],
    queryFn: async () => unwrap(await apiClient.getAfterHours()),
    staleTime: AFTER_HOURS_QUERY_STALE_MS,
    retry: (failureCount, failure) => failureCount < QUERY_RETRIES && isRetryableFailure(failure),
  })
}
