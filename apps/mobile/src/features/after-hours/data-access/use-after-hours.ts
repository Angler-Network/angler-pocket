import type { AfterHoursFeed } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { AFTER_HOURS_QUERY_STALE_MS, JUST_CLOSED_MS, JUST_CLOSED_REFETCH_MS } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'
import { marketPhase } from '@/features/markets/util/market-phase'

/** A failed refresh keeps the last feed in `data` next to `error`; the screen decides which to show. */
export function useAfterHours() {
  return useQuery<AfterHoursFeed, ApiFailure>({
    queryKey: ['after-hours'],
    queryFn: async () => unwrap(await apiClient.getAfterHours()),
    staleTime: AFTER_HOURS_QUERY_STALE_MS,
    // The first minutes after the bell have no moves yet: read the feed again until they have.
    refetchInterval: (query) => {
      const market = query.state.data?.items[0]?.market
      return market !== undefined && marketPhase(market, Date.now(), JUST_CLOSED_MS) === 'just-closed'
        ? JUST_CLOSED_REFETCH_MS
        : false
    },
    retry: retryApiQuery,
  })
}
