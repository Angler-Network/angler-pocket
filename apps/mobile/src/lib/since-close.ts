import type { AfterHoursItem } from '@angler-pocket/shared'

/** A story that came out after the last close of its exchange: the exchange has not traded on it yet. */
export function isSinceClose(item: Pick<AfterHoursItem, 'publishedAt' | 'market'>): boolean {
  return Date.parse(item.publishedAt) >= Date.parse(item.market.lastCloseAt)
}
