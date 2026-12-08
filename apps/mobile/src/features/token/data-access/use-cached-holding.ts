import type { Holding, Portfolio } from '@angler-pocket/shared'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

/**
 * The holding this screen was opened from. It comes from the portfolio cache, which is already parsed against the
 * schema, so the name and symbol never travel through the route where a deep link could set them.
 */
export function useCachedHolding(mint: string): Holding | undefined {
  const queryClient = useQueryClient()

  return useMemo(() => {
    for (const [, portfolio] of queryClient.getQueriesData<Portfolio>({ queryKey: ['portfolio'] })) {
      const holding = portfolio?.holdings.find((candidate) => candidate.mint === mint)
      if (holding !== undefined) return holding
    }
    return undefined
  }, [mint, queryClient])
}
