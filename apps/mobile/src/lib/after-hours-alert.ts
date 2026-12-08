import type { AfterHoursItem } from '@angler-pocket/shared'

import { z } from 'zod'

import { formatChange } from './change'

// It only selects an item of the feed: the mint and everything else come from the feed, not from the notification.
const storyIdSchema = z.string().min(1)

export type AfterHoursWatch = {
  /** Tickers the user follows. */
  followed: ReadonlySet<string>
  /** Mints of the tokens the wallet holds. */
  heldMints: ReadonlySet<string>
}

/**
 * The news that came out while the exchange was closed, after `since`, about a stock the user follows or whose token the
 * wallet holds, and that has not alerted yet. Newest first.
 */
export function matchAfterHoursAlerts(
  items: readonly AfterHoursItem[],
  watch: AfterHoursWatch,
  alerted: ReadonlySet<string>,
  since: Date,
): AfterHoursItem[] {
  return items
    .filter(
      (item) =>
        item.closedAtPublish &&
        Date.parse(item.publishedAt) > since.getTime() &&
        !alerted.has(item.id) &&
        (watch.followed.has(item.ticker) || watch.heldMints.has(item.token.mint)),
    )
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}

export type AfterHoursNotificationContent = {
  title: string
  body: string
  data: { storyId: string; mint: string }
}

/**
 * For example the title "NVDA +1.20% on Solana" and the body "Market closed · Nvidia unveils a new chip". The number is the
 * move since the last close of the exchange, as on the card and the widget.
 */
export function toAfterHoursNotification(item: AfterHoursItem): AfterHoursNotificationContent {
  const move = item.moveSinceLastClosePct ?? item.moveSincePublishPct
  return {
    title: move === null ? `${item.ticker} news, market closed` : `${item.ticker} ${formatChange(move)} on Solana`,
    body: `Market closed · ${item.title}`,
    data: { storyId: item.id, mint: item.token.mint },
  }
}

/** The story a tapped notification carries, or null when the data is not an After Hours alert. */
export function storyIdFromNotificationData(data: Record<string, unknown>): string | null {
  const storyId = storyIdSchema.safeParse(data.storyId)
  return storyId.success ? storyId.data : null
}
