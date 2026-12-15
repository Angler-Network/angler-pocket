import type { StoryItem } from '../src/first-publication/angler-feed'

/** A news item of the feed as the schema parses it. */
export function storyItem(fields: Partial<StoryItem> & Pick<StoryItem, 'id' | 'published_at'>): StoryItem {
  return {
    title: `Story ${fields.id}`,
    url: `https://news.example.com/${fields.id}`,
    entities: [],
    importance_score: 0,
    source_id: null,
    canonical_id: null,
    ...fields,
  }
}
