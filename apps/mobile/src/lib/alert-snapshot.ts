import type { AfterHoursItem } from '@angler-pocket/shared'
import { z } from 'zod'

/** What the app read when an After Hours alert was made: the later screens compare the feed with it. */
const alertSnapshotSchema = z.object({
  storyId: z.string(),
  ticker: z.string(),
  mint: z.string(),
  /** The multiplier of the token at `readAt`; a price is compared only with one read under the same multiplier. */
  multiplier: z.number().positive(),
  /** The price of one token at `readAt`; null when the feed had none, and then no change is shown. */
  priceUsd: z.number().positive().nullable(),
  /** The `asOf` of the feed that the alert was made from. */
  readAt: z.iso.datetime(),
  /** The instant the notification was made, by the clock of the phone. */
  createdAt: z.iso.datetime(),
  /** The stories about the stock that the feed had then: not new later, even when they were published after the alert. */
  knownIds: z.array(z.string()),
})
export type AlertSnapshot = z.infer<typeof alertSnapshotSchema>

/** The snapshots by story id; the newest keep their place when there are more than the limit. */
export const alertSnapshotsSchema = z.record(z.string(), alertSnapshotSchema)
export type AlertSnapshots = z.infer<typeof alertSnapshotsSchema>

/** The part of a feed read that the snapshot and the comparison need. */
export type FeedRead = { asOf: string; items: readonly AfterHoursItem[] }

export function makeSnapshot(item: AfterHoursItem, feed: FeedRead, createdAt: Date): AlertSnapshot {
  return {
    storyId: item.id,
    ticker: item.ticker,
    mint: item.token.mint,
    multiplier: item.token.multiplier,
    priceUsd: item.token.priceUsd,
    readAt: feed.asOf,
    createdAt: createdAt.toISOString(),
    knownIds: feed.items.filter((other) => other.ticker === item.ticker).map((other) => other.id),
  }
}

/** The snapshots with a new one added; the oldest by `createdAt` go when more than `limit` remain. */
export function withSnapshot(snapshots: AlertSnapshots, snapshot: AlertSnapshot, limit: number): AlertSnapshots {
  const all = Object.values({ ...snapshots, [snapshot.storyId]: snapshot })
  const newest = all.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, limit)
  return Object.fromEntries(newest.map((entry) => [entry.storyId, entry]))
}

type SinceStory = {
  id: string
  title: string
  source: string | null
  publishedAt: string
  /** True when the story is older than the alert and reached the feed after it. */
  addedLater: boolean
}

type SincePrice = {
  fromUsd: number
  fromAt: string
  toUsd: number
  toAt: string
  /** Our calculation: 100 × (to / from − 1). */
  changePct: number
}

export type SinceAlert = {
  createdAt: string
  /** Null when no honest comparison exists: no price then, another token or multiplier now, or no later read. */
  price: SincePrice | null
  /** The newest new stories, at most `maxStories`. */
  stories: SinceStory[]
  /** New stories beyond `stories`. */
  moreStories: number
}

function priceSince(snapshot: AlertSnapshot, feed: FeedRead): SincePrice | null {
  if (snapshot.priceUsd === null) return null
  if (Date.parse(feed.asOf) <= Date.parse(snapshot.readAt)) return null
  const now = feed.items.find((item) => item.ticker === snapshot.ticker && item.token.mint === snapshot.mint)
  if (now === undefined || now.token.priceUsd === null || now.token.multiplier !== snapshot.multiplier) return null
  return {
    fromUsd: snapshot.priceUsd,
    fromAt: snapshot.readAt,
    toUsd: now.token.priceUsd,
    toAt: feed.asOf,
    changePct: 100 * (now.token.priceUsd / snapshot.priceUsd - 1),
  }
}

/**
 * What the feed shows now that it did not show when the alert was made: the price of the same token against the price in
 * the snapshot, and the stories about the stock that were not in the feed then, newest first.
 */
export function sinceAlert(snapshot: AlertSnapshot, feed: FeedRead, maxStories: number): SinceAlert {
  const known = new Set([snapshot.storyId, ...snapshot.knownIds])
  const asOfMs = Date.parse(feed.asOf)
  const createdMs = Date.parse(snapshot.createdAt)
  const fresh = feed.items
    .filter((item) => item.ticker === snapshot.ticker && !known.has(item.id) && Date.parse(item.publishedAt) <= asOfMs)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  return {
    createdAt: snapshot.createdAt,
    price: priceSince(snapshot, feed),
    stories: fresh.slice(0, maxStories).map((item) => ({
      id: item.id,
      title: item.title,
      source: item.source,
      publishedAt: item.publishedAt,
      addedLater: Date.parse(item.publishedAt) <= createdMs,
    })),
    moreStories: Math.max(0, fresh.length - maxStories),
  }
}
