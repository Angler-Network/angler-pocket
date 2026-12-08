import type { AfterHoursItem, EarningsEvent } from '@angler-pocket/shared'

import { formatChange } from './change'
import { formatPrice } from './format'

/** The tickers to ask the earnings route about: the followed ones, and those of the held tokens that the feed knows. */
export function watchedTickers(
  followed: readonly string[],
  items: readonly Pick<AfterHoursItem, 'ticker' | 'token'>[],
  heldMints: ReadonlySet<string>,
  max: number,
): string[] {
  const held = items.filter((item) => heldMints.has(item.token.mint)).map((item) => item.ticker)
  return [...new Set([...followed, ...held])].slice(0, max)
}

/** The newest news of the ticker, or null when the feed has none. */
export function latestNewsOf(ticker: string, items: readonly AfterHoursItem[]): AfterHoursItem | null {
  let latest: AfterHoursItem | null = null
  for (const item of items) {
    if (item.ticker === ticker && (latest === null || Date.parse(item.publishedAt) > Date.parse(latest.publishedAt))) {
      latest = item
    }
  }
  return latest
}

export type EarningsNotificationContent = {
  title: string
  body: string
  data: { ticker: string; mint: string; storyId?: string }
}

/**
 * For example the title "NVDA reported after the close" and the body "$182.40 on Solana · +1.20% since the release",
 * and under it the title of the latest news. A tap opens that story, or the token when there is no news.
 */
export function toEarningsNotification(event: EarningsEvent, news: AfterHoursItem | null): EarningsNotificationContent {
  const { priceUsd } = event.token
  const price = priceUsd === null ? 'No price yet' : formatPrice(priceUsd)
  const move =
    event.moveSinceReleasePct === null ? '' : ` · ${formatChange(event.moveSinceReleasePct)} since the release`
  const lines = [`${price} on Solana${move}`, ...(news === null ? [] : [news.title])]
  return {
    title: `${event.ticker} reported after the close`,
    body: lines.join('\n'),
    data: { ticker: event.ticker, mint: event.token.mint, ...(news === null ? {} : { storyId: news.id }) },
  }
}

export function earningsNotificationId(ticker: string, prefix: string): string {
  return `${prefix}${ticker}`
}

/**
 * The shown earnings notifications to remove: those whose event is over (the ticker has no event and its filings were
 * read) or that the user no longer watches. A ticker that the API could not read keeps its notification as it is.
 */
export function endedEarningsIds(
  shownIds: readonly string[],
  activeTickers: readonly string[],
  unavailable: readonly string[],
  prefix: string,
): string[] {
  const keep = new Set([...activeTickers, ...unavailable].map((ticker) => earningsNotificationId(ticker, prefix)))
  return shownIds.filter((id) => id.startsWith(prefix) && !keep.has(id))
}
