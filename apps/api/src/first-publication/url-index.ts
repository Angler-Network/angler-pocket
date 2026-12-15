import { createRefreshing } from '../core/refreshing'
import type { StoryFeed, StoryItem } from './angler-feed'
import { normalizeUrl } from './normalize-url'
import { MS_PER_MINUTE } from '../core/time'

type UrlLookup = { status: 'warming' } | { status: 'ready'; item: StoryItem | null }

/**
 * The news of a window, found by link. The window is read once from Angler (about 65 pages), then again from a little
 * before the end of the last read, so a read after the first is one or two pages. Items that left the window are dropped.
 * Until the first read is done a lookup answers `warming` and does not wait: the read takes seconds. A failed read keeps
 * the last good index. Nothing here opens a link; the key of an item is its own link, normalized.
 */
export function createUrlIndex({
  feed,
  windowMs,
  overlapMinutes,
  refreshMs,
  now = Date.now,
}: {
  feed: Pick<StoryFeed, 'since'>
  windowMs: number
  overlapMinutes: number
  refreshMs: number
  now?: () => number
}) {
  const items = new Map<string, { item: StoryItem; at: number }>()
  let readUntil: number | null = null
  let warm = false

  const reading = createRefreshing({
    label: 'first publication index',
    ttlMs: refreshMs,
    now,
    async build() {
      const startedAt = now()
      const from = readUntil === null ? startedAt - windowMs : readUntil - overlapMinutes * MS_PER_MINUTE
      for (const item of await feed.since(new Date(from))) {
        const key = item.url ? normalizeUrl(item.url) : null
        if (key !== null && !items.has(key)) items.set(key, { item, at: Date.parse(item.published_at) })
      }
      for (const [key, { at }] of items) if (at < startedAt - windowMs) items.delete(key)
      readUntil = startedAt
      warm = true
      return items.size
    },
  })

  return {
    /** `key` is a link from `normalizeUrl`. */
    async find(key: string): Promise<UrlLookup> {
      if (!warm) {
        reading.get().catch((error: unknown) => {
          console.warn(
            `first publication index: first read failed: ${error instanceof Error ? error.message : 'unknown'}`,
          )
        })
        return { status: 'warming' }
      }
      await reading.fresh()
      return { status: 'ready', item: items.get(key)?.item ?? null }
    },
  }
}
export type UrlIndex = ReturnType<typeof createUrlIndex>
