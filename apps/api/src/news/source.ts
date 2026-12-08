import type { AnglerNewsItem } from './angler-schema'

export interface NewsSource {
  /** Newest news that mentions the coin symbol, at most `limit` items. */
  latest(symbol: string, limit: number): Promise<AnglerNewsItem[]>
}
