import { z } from 'zod'

import type { Config } from '../config'
import { fetchAnglerItems } from '../news/angler-client'
import type { Fetch } from '../upstream'

const equityEntitySchema = z.object({
  type: z.literal('equity'),
  name: z.string(),
  // The ticker, as Angler writes it: `NVDA`, `BF.B`, `LLOY.L`.
  canonical_id: z.string().min(1),
  role: z.string().nullish(),
  confidence: z.number(),
})
export type EquityEntity = z.infer<typeof equityEntitySchema>

export const equityNewsItemSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  url: z.httpUrl().nullish().catch(null),
  summary_short: z.string().nullish(),
  source_name: z.string().nullish(),
  published_at: z.iso.datetime({ offset: true }),
  // Entities of other types are not read; an equity entity that does not fit is dropped, not the item.
  entities: z
    .array(z.unknown())
    .nullish()
    .transform((entities) =>
      (entities ?? []).flatMap((entity) => {
        const parsed = equityEntitySchema.safeParse(entity)
        return parsed.success ? [parsed.data] : []
      }),
    ),
})
export type EquityNewsItem = z.infer<typeof equityNewsItemSchema>

const NEWS_LANGUAGE = 'en'
// The largest page that Angler sends.
const PAGE_SIZE = 200

export interface EquityNewsSource {
  /** The newest news since `from` that is at least this important, at most `limit` items, newest first. */
  latest(from: Date, limit: number): Promise<EquityNewsItem[]>
}

/** Angler cannot filter by entity type, so the feed reads the important news of the window and keeps the equity items. */
export function createAnglerEquityNews(config: Config, fetchImpl: Fetch = fetch): EquityNewsSource {
  const { maxPages, minImportance } = config.afterHours
  return {
    async latest(from, limit) {
      const items: EquityNewsItem[] = []
      let cursor: string | null = null
      for (let page = 1; page <= maxPages && items.length < limit; page++) {
        const params: Record<string, string> = {
          limit: String(PAGE_SIZE),
          lang: NEWS_LANGUAGE,
          from: from.toISOString(),
          min_importance: String(minImportance),
        }
        if (cursor !== null) params.cursor = cursor
        const result = await fetchAnglerItems(config, fetchImpl, params, equityNewsItemSchema)
        items.push(...result.items.filter((item) => item.entities.length > 0))
        cursor = result.nextCursor
        if (cursor === null) break
        if (page === maxPages)
          console.warn(`after hours: stopped at ${maxPages} pages of news, the window is not read to its start`)
      }
      return items.slice(0, limit)
    },
  }
}
