import type { Alert } from '@angler-pocket/shared'

import { MAX_NEWS_LIMIT, newsForMints, type NewsDeps } from '../news/service'
import { dropSymbolCollisions, type HeldToken, matchAlerts } from './match'

type AlertsServiceOptions = {
  news: NewsDeps
  /** The tokens a wallet holds, most valuable first. Stablecoins may be in the list: the news service skips them. */
  heldTokens: (wallet: string) => Promise<HeldToken[]>
  /** At most this many held tokens are looked at (the portfolio cap). */
  maxTokens: number
  /** The news feed covers this many of the held tokens that can have news. */
  maxMints: number
  minImportance: number
}

export function createAlertsService({ heldTokens, maxMints, maxTokens, minImportance, news }: AlertsServiceOptions) {
  return {
    async alertsFor(wallet: string, since: Date): Promise<Alert[]> {
      const unique = [...new Map((await heldTokens(wallet)).map((token) => [token.mint, token])).values()]
      const held = dropSymbolCollisions(unique.slice(0, maxTokens))
      if (held.length === 0) return []
      // One page of the newest items is all an alert poll needs.
      const feed = await newsForMints(
        news,
        held.map((token) => token.mint),
        MAX_NEWS_LIMIT,
        maxMints,
      )
      return matchAlerts(feed.items, held, since, minImportance)
    },
  }
}
