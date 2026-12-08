import type { Address } from '@solana/kit'

import { PortfolioUiSeekerHeader } from '@/features/portfolio/ui/portfolio-ui-seeker-header'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'

/** A failed lookup shows no header: the portfolio below does not depend on it. */
export function PortfolioFeatureSeekerHeader({ address }: { address: Address }) {
  const { data: domain } = useGetPrimarySkrDomain(address)
  const { data: isSeekerVerified } = useHasSeekerGenesisToken(address)

  return <PortfolioUiSeekerHeader address={address} domain={domain} isSeekerVerified={isSeekerVerified} />
}
