import type { Address } from '@solana/kit'

import { useSeekerCard } from '@/features/seeker/data-access/use-seeker-card'
import { SeekerUiCard } from '@/features/seeker/ui/seeker-ui-card'
import { seekerLines } from '@/features/seeker/util/seeker-lines'

type SeekerFeatureCardProps = {
  address: Address
  /** Compact is for the top of the portfolio and only shows for a wallet with holdings. */
  variant: 'full' | 'compact'
}

export function SeekerFeatureCard({ address, variant }: SeekerFeatureCardProps) {
  const { state, hasHoldings } = useSeekerCard(address)
  const compact = variant === 'compact'

  if (compact && !hasHoldings) return null
  return <SeekerUiCard compact={compact} lines={seekerLines(state)} />
}
