import { SKR_MINT } from '@angler-pocket/shared'
import type { Address } from '@solana/kit'

import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'
import type { SeekerCardState } from '@/features/seeker/util/seeker-lines'
import { useSeekerIdentity } from '@/features/wallet/data-access/use-seeker-identity'

/** The SKR balance is read from the portfolio, the same cached read the Portfolio tab uses; SKR is never dust there. */
export function useSeekerCard(address: Address): { state: SeekerCardState; hasHoldings: boolean } {
  const { domain, isChecking, isSeekerVerified, isUnknown } = useSeekerIdentity(address)
  const portfolio = usePortfolio(address)
  const holdings = portfolio.data?.holdings ?? []
  const skr = holdings.find((holding) => holding.mint === SKR_MINT)

  return {
    state: {
      identity: isChecking ? 'checking' : isUnknown ? 'unknown' : 'ready',
      balance: portfolio.data !== undefined ? 'ready' : portfolio.isError ? 'unknown' : 'checking',
      domain,
      isSeekerVerified,
      skr: { amount: skr?.amount ?? 0, valueUsd: skr?.valueUsd ?? null },
    },
    hasHoldings: holdings.length > 0,
  }
}
