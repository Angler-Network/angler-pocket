import type { AfterHoursItem } from '@angler-pocket/shared'

import { formatChange } from '../../../lib/change'
import { formatPrice } from '../../../lib/format'
import { exchangeWeekday } from './market-clock'

/** "Since Fri close": the reference of the move on the board. */
export function formatSinceCloseLabel(lastCloseAt: string): string {
  return `Since ${exchangeWeekday(lastCloseAt)} close`
}

/** "After hours · Thu": when the story came out, on the clock of the exchange. */
export function formatStoryWhen(item: Pick<AfterHoursItem, 'closedAtPublish' | 'publishedAt'>): string {
  const day = exchangeWeekday(item.publishedAt)
  return item.closedAtPublish ? `After hours · ${day}` : `Market hours · ${day}`
}

/** "$127.68 · -0.04% since Fri close · -1.4% since this story"; a part the feed has no number for is left out. */
export function formatStoryMoves(
  item: Pick<AfterHoursItem, 'market' | 'moveSinceLastClosePct' | 'moveSincePublishPct' | 'token'>,
): string {
  const parts: string[] = []
  if (item.token.priceUsd !== null) parts.push(formatPrice(item.token.priceUsd))
  if (item.moveSinceLastClosePct !== null) {
    parts.push(`${formatChange(item.moveSinceLastClosePct)} since ${exchangeWeekday(item.market.lastCloseAt)} close`)
  }
  if (item.moveSincePublishPct !== null) parts.push(`${formatChange(item.moveSincePublishPct)} since this story`)
  return parts.join(' · ')
}
