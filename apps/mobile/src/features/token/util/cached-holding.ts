import type { Holding, Portfolio } from '@angler-pocket/shared'
import type { QueryClient } from '@tanstack/react-query'

/**
 * The holding of `mint` in the portfolio of `address` that the app has loaded. Only that wallet's entry is read, the one
 * the Portfolio tab reads (`['portfolio', address]`): another wallet that was on screen before, such as the sample, is
 * still in the cache and is not the wallet of the screen.
 */
export function cachedHolding(queryClient: QueryClient, address: string | null, mint: string): Holding | undefined {
  if (address === null) return undefined
  const portfolio = queryClient.getQueryData<Portfolio>(['portfolio', address])
  return portfolio?.holdings.find((candidate) => candidate.mint === mint)
}
