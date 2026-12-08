import type { Alert } from '@angler-pocket/shared'

import { newsForMints, type NewsDeps } from '../news/service'
import { type HeldToken, matchAlerts } from './match'

// The news route caps a page at 50 items; one page of the newest items is all an alert poll needs.
const ALERT_FEED_LIMIT = 50

type AlertsServiceOptions = {
  news: NewsDeps
  /** The tokens a wallet holds. Stablecoins may be in the list: the news service skips them. */
  heldTokens: (wallet: string) => Promise<HeldToken[]>
  maxMints: number
}

export function createAlertsService({ heldTokens, maxMints, news }: AlertsServiceOptions) {
  return {
    async alertsFor(wallet: string, since: Date): Promise<Alert[]> {
      const unique = [...new Map((await heldTokens(wallet)).map((token) => [token.mint, token])).values()]
      const held = unique.slice(0, maxMints)
      if (held.length === 0) return []
      const feed = await newsForMints(
        news,
        held.map((token) => token.mint),
        ALERT_FEED_LIMIT,
      )
      return matchAlerts(feed.items, held, since)
    },
  }
}
