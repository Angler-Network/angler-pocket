import type { NewsItem, PriceReaction } from '@angler-pocket/shared'

import type { AnglerNewsItem } from '../angler/schema'
import { cleanHeadline } from './story/headline'
import type { Company } from './story/names-company'
import { publisherOf } from './story/publisher'

export function mapNewsItem(item: AnglerNewsItem, reaction: PriceReaction | null, company?: Company): NewsItem {
  const englishTitle = item.translations?.en?.title?.trim()
  // `summary_short` is in the language of the item, so it only goes out with the title in that language.
  const translated = englishTitle !== undefined && englishTitle !== ''
  const summary = translated ? null : (item.summary_short ?? null)
  return {
    id: String(item.id),
    title: cleanHeadline(translated ? englishTitle : item.title, { summary, ...(company ? { company } : {}) }),
    summary,
    url: item.url ?? null,
    source: publisherOf(item),
    coins: item.coins ?? [],
    importance: item.importance_score,
    publishedAt: new Date(item.published_at).toISOString(),
    reaction,
  }
}
