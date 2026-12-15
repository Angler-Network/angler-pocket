import type { StockHit } from '@angler-pocket/shared'
import { keepPreviousData } from '@tanstack/react-query'

import { stockSearch } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'
import { searchQuery } from '@/features/markets/util/board/stock-search'
import { useDebouncedValue } from '@/lib/use-debounced-value'

/** The stocks that match what the user typed, asked once they stop typing. */
export function useStockSearch(text: string) {
  const typed = searchQuery(text, stockSearch)
  const query = searchQuery(useDebouncedValue(text, stockSearch.debounceMs), stockSearch)
  const result = useApiQuery<readonly StockHit[]>({
    queryKey: ['stock-search', query],
    queryFn: async () => unwrap(await apiClient.searchStocks(query ?? '')).results,
    enabled: query !== null,
    placeholderData: keepPreviousData,
    staleTime: stockSearch.staleMs,
  })

  return {
    error: result.error?.error ?? null,
    hits: result.data ?? [],
    // Typing, or the answer is on its way.
    isSearching: typed !== null && (query !== typed || result.isFetching),
    refetch: () => void result.refetch(),
  }
}
