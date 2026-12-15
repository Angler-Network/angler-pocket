import { solanaAddressSchema, type AfterHoursItem, type EarningsEvent } from '@angler-pocket/shared'
import { z } from 'zod'

import { formatChange } from '../../../../lib/format/change'
import { formatPrice } from '../../../../lib/format/format'
import { formatScalingCompact } from '../../../../lib/format/multiplier-label'

/** What the app remembers of a night that it has shown: enough to end it, to respect a swipe, and to keep watching it. */
const earningsRecordSchema = z.object({
  /** The release that the notification is about; a newer release of the same ticker is a new night. */
  releasedAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  mint: solanaAddressSchema,
  /** True when the user swiped the notification away: it is not shown again before `endsAt`. */
  dismissed: z.boolean(),
})
type EarningsRecord = z.infer<typeof earningsRecordSchema>
export const earningsRecordsSchema = z.record(z.string(), earningsRecordSchema)
/** By ticker. */
export type EarningsRecords = z.infer<typeof earningsRecordsSchema>

/** Splits the records into the nights that are over by the clock of the phone and those that go on. */
export function splitExpired(records: EarningsRecords, now: Date): { expired: string[]; running: EarningsRecords } {
  const entries = Object.entries(records)
  const isOver = ([, record]: [string, EarningsRecord]) => Date.parse(record.endsAt) <= now.getTime()
  return {
    expired: entries.filter(isOver).map(([ticker]) => ticker),
    running: Object.fromEntries(entries.filter((entry) => !isOver(entry))),
  }
}

/**
 * The tickers to ask the earnings route about: the followed ones, those of the held tokens that the feed knows, and those
 * of the nights that are running for a token that is still held, so that a night does not end when its news leaves the feed.
 */
export function watchedTickers(
  followed: readonly string[],
  items: readonly Pick<AfterHoursItem, 'ticker' | 'token'>[],
  heldMints: ReadonlySet<string>,
  running: EarningsRecords,
  max: number,
): string[] {
  const held = items.filter((item) => heldMints.has(item.token.mint)).map((item) => item.ticker)
  const keptHeld = Object.entries(running)
    .filter(([, record]) => heldMints.has(record.mint))
    .map(([ticker]) => ticker)
  return [...new Set([...followed, ...held, ...keptHeld])].slice(0, max)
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

type EarningsNotificationContent = {
  title: string
  body: string
  data: { ticker: string; mint: string; storyId?: string }
}

/**
 * For example the title "NVDA reported while Wall Street is closed" (a release after the close, before the open or at
 * the weekend) and the body "$182.40 on Solana · +1.20% since the release" (with
 * "(x8 adj.)" after the price for a stock whose price was divided by a multiplier),
 * and under it the title of the latest news. A tap opens that story, or the token when there is no news.
 */
export function toEarningsNotification(event: EarningsEvent, news: AfterHoursItem | null): EarningsNotificationContent {
  const { priceUsd } = event.token
  const price = priceUsd === null ? 'No price yet' : formatPrice(priceUsd)
  const move =
    event.moveSinceReleasePct === null ? '' : ` · ${formatChange(event.moveSinceReleasePct)} since the release`
  const scaling = formatScalingCompact(event.token.multiplier)
  const lines = [
    `${price}${scaling === null ? '' : ` (${scaling})`} on Solana${move}`,
    ...(news === null ? [] : [news.title]),
  ]
  return {
    title: `${event.ticker} reported while Wall Street is closed`,
    body: lines.join('\n'),
    data: { ticker: event.ticker, mint: event.token.mint, ...(news === null ? {} : { storyId: news.id }) },
  }
}

export function earningsNotificationId(ticker: string, prefix: string): string {
  return `${prefix}${ticker}`
}
