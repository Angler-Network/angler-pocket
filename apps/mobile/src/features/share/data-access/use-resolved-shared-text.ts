import { shareTarget, stockSearch } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'
import { resolveSharedText, type SharedOutcome } from '@/features/share/util/resolve-shared-text'

/** What a shared text is about: a token, a stock, several stocks, or nothing that the app knows. */
export function useResolvedSharedText(text: string) {
  const result = useApiQuery<SharedOutcome>({
    queryKey: ['shared-text', text],
    queryFn: () =>
      resolveSharedText(text, async (query) => unwrap(await apiClient.searchStocks(query)).results, {
        maxLookups: shareTarget.maxLookups,
        minNameLength: shareTarget.minNameLength,
        maxSearchLength: stockSearch.maxLength,
      }),
    // The same share is read once: a second open of the screen uses the answer.
    staleTime: stockSearch.staleMs,
  })

  return { outcome: result.data ?? null, error: result.error?.error ?? null, refetch: () => void result.refetch() }
}
