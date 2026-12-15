import { equityNewsItemSchema } from '../after-hours/equity-news'
import type { Config } from '../config'
import { fetchAnglerPage } from '../news/angler-client'
import type { Fetch } from '../core/upstream'
import { z } from 'zod'

/** An item of the feed with the fields of a publication, and the equities that Angler tags it with. */
const storyItemSchema = equityNewsItemSchema.extend({
  source_id: z.number().int().nullish(),
  // The id of the item that this row repeats, absent on the first row of a story. Not `entities[].canonical_id`, which is a ticker.
  canonical_id: z.number().int().nullish(),
})
export type StoryItem = z.infer<typeof storyItemSchema>

export const STORY_LANGUAGE = 'en'
// The largest page that Angler sends.
const PAGE_SIZE = 200

export interface StoryFeed {
  /** Every English item, duplicates included, published since `from`, newest first; at most `maxPages` pages. */
  since(from: Date): Promise<StoryItem[]>
  /** The rows that share a canonical with the item, the item itself left out. */
  related(id: number): Promise<StoryItem[]>
}

export function createAnglerStoryFeed(config: Config, fetchImpl: Fetch = fetch): StoryFeed {
  const { maxPages } = config.firstPublication
  return {
    async since(from) {
      const items: StoryItem[] = []
      let cursor: string | null = null
      for (let page = 1; page <= maxPages; page++) {
        const params: Record<string, string> = {
          limit: String(PAGE_SIZE),
          lang: STORY_LANGUAGE,
          include_duplicates: 'true',
          from: from.toISOString(),
        }
        if (cursor !== null) params.cursor = cursor
        const result = await fetchAnglerPage(config, fetchImpl, '/v1/news', params, storyItemSchema)
        items.push(...result.items)
        cursor = result.nextCursor
        if (cursor === null) return items
      }
      console.warn(`first publication: stopped at ${maxPages} pages of news, the window is not read to its start`)
      return items
    },
    async related(id) {
      return (await fetchAnglerPage(config, fetchImpl, `/v1/news/${id}/related`, {}, storyItemSchema)).items
    },
  }
}
