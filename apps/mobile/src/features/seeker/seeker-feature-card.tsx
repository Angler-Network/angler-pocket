import type { Address } from '@solana/kit'

import { useSeekerCard } from '@/features/seeker/data-access/use-seeker-card'
import { SeekerUiCard } from '@/features/seeker/ui/seeker-ui-card'
import { seekerView } from '@/features/seeker/util/seeker-lines'

type SeekerFeatureCardProps = {
  address: Address
  /** Compact is for the portfolio, under the total, and has no explanations; full is for Settings. */
  variant: 'full' | 'compact'
}

export function SeekerFeatureCard({ address, variant }: SeekerFeatureCardProps) {
  const state = useSeekerCard(address)
  return <SeekerUiCard showHints={variant === 'full'} view={seekerView(state)} />
}
