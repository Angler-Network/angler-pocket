import { useBoard } from '@/features/after-hours/data-access/use-board'
import { useCachedHolding } from '@/features/token/data-access/use-cached-holding'
import { type TokenIdentity, tokenIdentity } from '@/features/token/util/token-identity'

/** The symbol and name of a token screen, from the board (tokenized stocks) and the portfolio the app has loaded. */
export function useTokenIdentity(mint: string): TokenIdentity {
  const holding = useCachedHolding(mint)
  const stocks = useBoard().data?.items ?? []
  return tokenIdentity(mint, holding, stocks)
}
