import type { FirstPublication } from '@angler-pocket/shared'

import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'
import { shareTarget } from '@/config'

/** What Angler holds about the link of a share: the oldest publication of its story, and the move of the stock since then. */
export function useFirstPublication(link: string) {
  const result = useApiQuery<FirstPublication>({
    queryKey: ['first-publication', link],
    queryFn: async () => unwrap(await apiClient.getFirstPublication(link)),
    staleTime: shareTarget.storyStaleMs,
  })
  return { data: result.data ?? null, error: result.error?.error ?? null, isPending: result.isPending }
}
