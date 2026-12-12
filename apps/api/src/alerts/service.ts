import type { AfterHoursFeed, Alert } from '@angler-pocket/shared'

import { MAX_NEWS_LIMIT, newsForMints, type NewsDeps } from '../news/service'
import { settleAll } from '../news/settle'
import { dropSymbolCollisions, type HeldStock, type HeldToken, matchAlerts, matchStoryAlerts } from './match'

type AlertsServiceOptions = {
  news: NewsDeps
  /** The After Hours feed: the stories about the companies of held tokenized stocks come from it. */
  stories: () => Promise<AfterHoursFeed>
  /** The tokens a wallet holds, most valuable first. Stablecoins may be in the list: the news service skips them. */
  heldTokens: (wallet: string) => Promise<HeldToken[]>
  /** At most this many held tokens are looked at (the portfolio cap). */
  maxTokens: number
  /** The news feed covers this many of the held tokens that can have news. */
  maxMints: number
  minImportance: number
}

/** Splits the held tokens into tokenized stocks, which have a company, and the rest, which are coins. */
async function splitHeld(
  news: NewsDeps,
  held: readonly HeldToken[],
): Promise<{ stocks: HeldStock[]; coins: HeldToken[] }> {
  const infos = await settleAll(
    held.map((token) => news.market.tokens.byMint(token.mint)),
    'token lookup',
  )
  const stocks: HeldStock[] = []
  const coins: HeldToken[] = []
  held.forEach((token, index) => {
    const company = infos[index]?.company
    if (company === undefined) coins.push(token)
    else stocks.push({ ...token, ticker: company.ticker })
  })
  return { stocks, coins }
}

/**
 * Alerts for a wallet: for a held coin, the news that Angler tags with it; for a held tokenized stock, the stories of its
 * company in the After Hours feed, the same stories that the feed shows. A story that both ways find is one alert.
 */
export function createAlertsService({
  heldTokens,
  maxMints,
  maxTokens,
  minImportance,
  news,
  stories,
}: AlertsServiceOptions) {
  return {
    async alertsFor(wallet: string, since: Date): Promise<Alert[]> {
      const unique = [...new Map((await heldTokens(wallet)).map((token) => [token.mint, token])).values()]
      const held = dropSymbolCollisions(unique.slice(0, maxTokens))
      if (held.length === 0) return []
      const { coins, stocks } = await splitHeld(news, held)

      // One page of the newest items is all an alert poll needs.
      const coinFeed =
        coins.length === 0
          ? { items: [] }
          : await newsForMints(
              news,
              coins.map((token) => token.mint),
              MAX_NEWS_LIMIT,
              maxMints,
            )
      const fromCoins = matchAlerts(coinFeed.items, coins, since, minImportance)
      const fromStories = stocks.length === 0 ? [] : matchStoryAlerts((await stories()).items, stocks, since)

      const byId = new Map([...fromStories, ...fromCoins].map((alert) => [alert.id, alert]))
      return [...byId.values()].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    },
  }
}
