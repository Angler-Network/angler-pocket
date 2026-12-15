import { equityNewsItemSchema } from '../after-hours/equity-news'
import type { Config } from '../core/config'
import { fetchAnglerPage, fetchAnglerPages, NEWS_LANGUAGE } from '../angler/client'
import type { Fetch } from '../core/upstream'
import { z } from 'zod'

/** An item of the feed with the fields of a publication, and the equities that Angler tags it with. */
const storyItemSchema = equityNewsItemSchema.extend({
  source_id: z.number().int().nullish(),
  // The id of the item that this row repeats, absent on the first row of a story. Not `entities[].canonical_id`, which is a ticker.
  canonical_id: z.number().int().nullish(),
})
export type StoryItem = z.infer<typeof storyItemSchema>

export const STORY_LANGUAGE = NEWS_LANGUAGE

export interface StoryFeed {
  /** Every English item, duplicates included, published since `from`, newest first; at most `maxPages` pages. */
  since(from: Date): Promise<StoryItem[]>
  /** The rows that share a canonical with the item, the item itself left out. */
  related(id: number): Promise<StoryItem[]>
}

export function createAnglerStoryFeed(config: Config, fetchImpl: Fetch = fetch): StoryFeed {
  const { maxPages } = config.firstPublication
  return {
    since: (from) =>
      fetchAnglerPages({
        config,
        fetchImpl,
        params: { include_duplicates: 'true', from: from.toISOString() },
        itemSchema: storyItemSchema,
        maxPages,
        label: 'first publication',
      }),
    async related(id) {
      return (await fetchAnglerPage(config, fetchImpl, `/v1/news/${id}/related`, {}, storyItemSchema)).items
    },
  }
}
