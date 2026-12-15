import type { Health } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { HEALTH_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/platform/api/api'
import { type ApiFailure, unwrap } from '@/platform/api/api-client'
import { retryApiQuery } from '@/platform/api/retry-api-query'

/** `data.demo` is true when the backend serves recorded fixtures instead of live data. */
export function useApiHealth() {
  return useQuery<Health, ApiFailure>({
    queryKey: ['api-health'],
    queryFn: async () => unwrap(await apiClient.getHealth()),
    staleTime: HEALTH_QUERY_STALE_MS,
    retry: retryApiQuery,
  })
}
