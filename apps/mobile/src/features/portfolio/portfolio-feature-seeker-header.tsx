import type { Address } from '@solana/kit'

import { Card } from '@/components/ui/data/card'
import { useSeekerIdentity } from '@/features/wallet/data-access/use-seeker-identity'
import { WalletUiIdentity } from '@/features/wallet/ui/wallet-ui-identity'

/** A failed lookup leaves the bare address: the portfolio below does not depend on it. */
export function PortfolioFeatureSeekerHeader({ address }: { address: Address }) {
  const identity = useSeekerIdentity(address)

  return (
    <Card className="p-4">
      <WalletUiIdentity address={address} {...identity} />
    </Card>
  )
}
