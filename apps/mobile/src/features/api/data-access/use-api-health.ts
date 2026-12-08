import type { Health } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { HEALTH_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'

/** `data.demo` is true when the backend serves recorded fixtures instead of live data. */
export function useApiHealth() {
  return useQuery<Health, ApiFailure>({
    queryKey: ['api-health'],
    queryFn: async () => unwrap(await apiClient.getHealth()),
    staleTime: HEALTH_QUERY_STALE_MS,
    retry: retryApiQuery,
  })
}
