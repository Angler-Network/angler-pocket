import type { Health } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { HEALTH_QUERY_STALE_MS, QUERY_RETRIES } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, isRetryableFailure, unwrap } from '@/features/api/data-access/api-client'

/** `data.demo` is true when the backend serves recorded fixtures instead of live data. */
export function useApiHealth() {
  return useQuery<Health, ApiFailure>({
    queryKey: ['api-health'],
    queryFn: async () => unwrap(await apiClient.getHealth()),
    staleTime: HEALTH_QUERY_STALE_MS,
    retry: (failureCount, failure) => failureCount < QUERY_RETRIES && isRetryableFailure(failure),
  })
}
