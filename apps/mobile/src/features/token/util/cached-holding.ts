import type { Holding, Portfolio } from '@angler-pocket/shared'
import type { QueryClient } from '@tanstack/react-query'

/** The holding of `mint` in a portfolio the app has loaded, from the query cache; the address is not used yet. */
export function cachedHolding(queryClient: QueryClient, address: string | null, mint: string): Holding | undefined {
  void address
  for (const [, portfolio] of queryClient.getQueriesData<Portfolio>({ queryKey: ['portfolio'] })) {
    const holding = portfolio?.holdings.find((candidate) => candidate.mint === mint)
    if (holding !== undefined) return holding
  }
  return undefined
}
