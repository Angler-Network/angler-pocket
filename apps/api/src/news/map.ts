import type { NewsItem, PriceReaction } from '@angler-pocket/shared'

import type { AnglerNewsItem } from './angler-schema'

export function mapNewsItem(item: AnglerNewsItem, reaction: PriceReaction | null): NewsItem {
  const englishTitle = item.translations?.en?.title?.trim()
  // `summary_short` is in the language of the item, so it only goes out with the title in that language.
  const translated = englishTitle !== undefined && englishTitle !== ''
  return {
    id: String(item.id),
    title: translated ? englishTitle : item.title,
    summary: translated ? null : (item.summary_short ?? null),
    url: item.url ?? null,
    source: item.source_name ?? null,
    coins: item.coins ?? [],
    importance: item.importance_score,
    publishedAt: new Date(item.published_at).toISOString(),
    reaction,
  }
}
