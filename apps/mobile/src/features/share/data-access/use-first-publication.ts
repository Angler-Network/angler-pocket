import { useQuery } from '@tanstack/react-query'
import type { FirstPublication } from '@angler-pocket/shared'

import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'
import { shareTarget } from '@/config'

/** What Angler holds about the link of a share: the oldest publication of its story, and the move of the stock since then. */
export function useFirstPublication(link: string) {
  const result = useQuery<FirstPublication, ApiFailure>({
    queryKey: ['first-publication', link],
    queryFn: async () => unwrap(await apiClient.getFirstPublication(link)),
    staleTime: shareTarget.storyStaleMs,
    retry: retryApiQuery,
  })
  return { data: result.data ?? null, error: result.error?.error ?? null, isPending: result.isPending }
}
