import type { Health } from '@angler-pocket/shared'

import { HEALTH_QUERY_STALE_MS } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'

/** `data.demo` is true when the backend serves recorded fixtures instead of live data. */
export function useApiHealth() {
  return useApiQuery<Health>({
    queryKey: ['api-health'],
    queryFn: async () => unwrap(await apiClient.getHealth()),
    staleTime: HEALTH_QUERY_STALE_MS,
  })
}
