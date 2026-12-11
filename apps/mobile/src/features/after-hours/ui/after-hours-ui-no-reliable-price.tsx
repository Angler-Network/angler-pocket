import type { UnreliableStory } from '@angler-pocket/shared'

import { EmptyState } from '@/components/empty-state'

type AfterHoursUiNoReliablePriceProps = { story: UnreliableStory }

/** In place of the price, the chart and the buttons of a stock the backend left out of the feed for its price. */
export function AfterHoursUiNoReliablePrice({ story }: AfterHoursUiNoReliablePriceProps) {
  return (
    <EmptyState
      description={`${story.company} has no price on Solana that we trust right now, so the app shows none and offers no trade. Check again later.`}
      icon="alert-circle-outline"
      title="No reliable price on Solana right now"
    />
  )
}
