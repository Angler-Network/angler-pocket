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

/**
 * The lines under a headline. The first gives the price at the last close, the price now and the move between them:
 * "Closed Fri at $131.87 · now $127.82 · -3.07%". The second, when the feed has the number, the move since the story:
 * "-1.40% since this story". A part the feed has no number for is left out.
 */
export function formatStoryMoves(
  item: Pick<
    AfterHoursItem,
    'market' | 'moveSinceLastClosePct' | 'moveSincePublishPct' | 'priceAtLastCloseUsd' | 'token'
  >,
): string[] {
  const { moveSinceLastClosePct: sinceClose, moveSincePublishPct: sincePublish, token } = item
  const day = exchangeWeekday(item.market.lastCloseAt)
  const parts: string[] = [`Closed ${day} at ${formatPrice(item.priceAtLastCloseUsd)}`]
  if (token.priceUsd !== null) parts.push(`now ${formatPrice(token.priceUsd)}`)
  if (sinceClose !== null) parts.push(formatChange(sinceClose))
  const lines = [parts.join(' · ')]
  if (sincePublish !== null) lines.push(`${formatChange(sincePublish)} since this story`)
  return lines
}
