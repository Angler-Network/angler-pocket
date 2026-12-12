import { useQuery } from '@tanstack/react-query'

import { shareTarget, stockSearch } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'
import { resolveSharedText, type SharedOutcome } from '@/features/share/util/resolve-shared-text'

/** What a shared text is about: a token, a stock, several stocks, or nothing that the app knows. */
export function useResolvedSharedText(text: string) {
  const result = useQuery<SharedOutcome, ApiFailure>({
    queryKey: ['shared-text', text],
    queryFn: () =>
      resolveSharedText(text, async (query) => unwrap(await apiClient.searchStocks(query)).results, {
        maxLookups: shareTarget.maxLookups,
        minNameLength: shareTarget.minNameLength,
        maxSearchLength: stockSearch.maxLength,
      }),
    // The same share is read once: a second open of the screen uses the answer.
    staleTime: stockSearch.staleMs,
    retry: retryApiQuery,
  })

  return { outcome: result.data ?? null, error: result.error?.error ?? null, refetch: () => void result.refetch() }
}
