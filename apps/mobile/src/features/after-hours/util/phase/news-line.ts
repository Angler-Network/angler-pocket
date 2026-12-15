import type { AfterHoursItem } from '@angler-pocket/shared'

import { formatChange } from '../../../../lib/format/change'
import { formatPrice } from '../../../../lib/format/format'
import { exchangeWeekday } from './market-clock'
import type { MarketPhase } from './market-phase'

/** "Solana price since Fri close": the reference of the move on the board. */
export function formatSinceCloseLabel(lastCloseAt: string): string {
  return `Solana price since ${exchangeWeekday(lastCloseAt)} close`
}

/** "After hours · Thu · Reuters": when the story came out, on the clock of the exchange, and who published it. */
export function formatStoryWhen(item: Pick<AfterHoursItem, 'closedAtPublish' | 'publishedAt' | 'source'>): string {
  const day = exchangeWeekday(item.publishedAt)
  return [item.closedAtPublish ? 'After hours' : 'Market hours', day, item.source].filter(Boolean).join(' · ')
}

type StoryMoves = Pick<
  AfterHoursItem,
  | 'market'
  | 'moveSessionPct'
  | 'moveSinceLastClosePct'
  | 'moveSincePublishPct'
  | 'moveToOpenPct'
  | 'priceAtLastCloseUsd'
  | 'token'
>

/**
 * The lines under a headline. Once the exchange has been closed a while, the first gives the token price on Solana at the
 * last close, the price now and the move between them: "On Solana: Fri close $131.87 · now $127.82 · -3.07%". It is not
 * the closing price of the exchange. Just after the bell that move
 * has nothing in it yet, so the move of the session that ended stands in its place: "... · Today +1.20%". While the exchange is open the first line gives the move to the bell and
 * today's: "By the open +6.80% · Today -1.20%". The second, when the feed has the number, the move since the story:
 * "-1.40% since this story". A part the feed has no number for is left out.
 */
export function formatStoryMoves(item: StoryMoves, phase: MarketPhase): string[] {
  const { moveSinceLastClosePct: sinceClose, moveSincePublishPct: sincePublish, token } = item
  const lines: string[] = []
  if (phase === 'open') {
    const parts: string[] = []
    if (item.moveToOpenPct !== null) parts.push(`By the open ${formatChange(item.moveToOpenPct)}`)
    if (item.moveSessionPct !== null) parts.push(`Today ${formatChange(item.moveSessionPct)}`)
    if (parts.length > 0) lines.push(parts.join(' · '))
  } else {
    const parts: string[] = [
      `On Solana: ${exchangeWeekday(item.market.lastCloseAt)} close ${formatPrice(item.priceAtLastCloseUsd)}`,
    ]
    if (token.priceUsd !== null) parts.push(`now ${formatPrice(token.priceUsd)}`)
    if (phase === 'closed' && sinceClose !== null) parts.push(formatChange(sinceClose))
    if (phase === 'just-closed' && item.moveSessionPct !== null)
      parts.push(`Today ${formatChange(item.moveSessionPct)}`)
    lines.push(parts.join(' · '))
  }
  if (sincePublish !== null) lines.push(`${formatChange(sincePublish)} since this story`)
  return lines
}
