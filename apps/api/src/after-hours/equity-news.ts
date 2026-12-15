import { z } from 'zod'

import type { Config } from '../core/config'
import { fetchAnglerPages } from '../angler/client'
import { anglerItemBaseSchema } from '../angler/schema'
import type { Fetch } from '../core/upstream'

const equityEntitySchema = z.object({
  type: z.literal('equity'),
  name: z.string(),
  // The ticker, as Angler writes it: `NVDA`, `BF.B`, `LLOY.L`.
  canonical_id: z.string().min(1),
  role: z.string().nullish(),
  confidence: z.number(),
})
export type EquityEntity = z.infer<typeof equityEntitySchema>

export const equityNewsItemSchema = anglerItemBaseSchema.extend({
  // Null in a recording made before the feed kept it.
  importance_score: z.number().int().min(0).max(100).nullish(),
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

interface EquityNewsSource {
  /** The newest news since `from` that is at least this important, at most `limit` items, newest first. */
  latest(from: Date, limit: number): Promise<EquityNewsItem[]>
}

/** Angler cannot filter by entity type, so the feed reads the important news of the window and keeps the equity items. */
export function createAnglerEquityNews(config: Config, fetchImpl: Fetch = fetch): EquityNewsSource {
  const { maxPages, minImportance } = config.afterHours
  return {
    async latest(from, limit) {
      const items = await fetchAnglerPages({
        config,
        fetchImpl,
        params: { from: from.toISOString(), min_importance: String(minImportance) },
        itemSchema: equityNewsItemSchema,
        maxPages,
        label: 'after hours',
        keep: (item) => item.entities.length > 0,
        limit,
      })
      return items.slice(0, limit)
    },
  }
}
