import { TtlCache } from '../core/cache'
import type { AnglerNewsItem } from '../angler/schema'
import type { NewsSource } from '../angler/source'
import { MS_PER_SECOND } from '../core/time'

/** A failed call is not cached; concurrent calls for the same symbol share one upstream request. */
export function cachedSource(source: NewsSource, ttlSeconds: number, now = Date.now): NewsSource {
  const cache = new TtlCache<AnglerNewsItem[]>(ttlSeconds * MS_PER_SECOND, now)
  return {
    latest: (symbol, limit) => cache.load(`${symbol}:${limit}`, () => source.latest(symbol, limit)),
  }
}
