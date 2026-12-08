import type { NewsItem, PriceReaction } from '@angler-pocket/shared'

import type { AnglerNewsItem } from './angler-schema'

export function mapNewsItem(item: AnglerNewsItem, reaction: PriceReaction | null): NewsItem {
  return {
    id: String(item.id),
    title: item.translations?.en?.title ?? item.title,
    summary: item.summary_short ?? null,
    url: item.url ?? null,
    source: item.source_name ?? null,
    coins: item.coins ?? [],
    importance: item.importance_score,
    publishedAt: new Date(item.published_at).toISOString(),
    reaction,
  }
}
