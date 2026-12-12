import type { StockHit } from '@angler-pocket/shared'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { stockSearch } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'
import { searchQuery } from '@/features/markets/util/stock-search'
import { useDebouncedValue } from '@/lib/use-debounced-value'

/** The stocks that match what the user typed, asked once they stop typing. */
export function useStockSearch(text: string) {
  const typed = searchQuery(text, stockSearch)
  const query = searchQuery(useDebouncedValue(text, stockSearch.debounceMs), stockSearch)
  const result = useQuery<readonly StockHit[], ApiFailure>({
    queryKey: ['stock-search', query],
    queryFn: async () => unwrap(await apiClient.searchStocks(query ?? '')).results,
    enabled: query !== null,
    placeholderData: keepPreviousData,
    staleTime: stockSearch.staleMs,
    retry: retryApiQuery,
  })

  return {
    error: result.error?.error ?? null,
    hits: result.data ?? [],
    // Typing, or the answer is on its way.
    isSearching: typed !== null && (query !== typed || result.isFetching),
    refetch: () => void result.refetch(),
  }
}
