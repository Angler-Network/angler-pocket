import { z } from 'zod'

/** The fields that every read of the Angler feed needs; a read adds the ones it uses. */
export const anglerItemBaseSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  // A link that is not http(s) is dropped, not trusted; the item stays.
  url: z.httpUrl().nullish().catch(null),
  summary_short: z.string().nullish(),
  source_name: z.string().nullish(),
  published_at: z.iso.datetime({ offset: true }),
})

export const anglerNewsItemSchema = anglerItemBaseSchema.extend({
  lang: z.string().nullish(),
  importance_score: z.number().int().min(0).max(100),
  coins: z.array(z.string()).nullish(),
  translations: z.object({ en: z.object({ title: z.string().nullish() }).nullish() }).nullish(),
})
export type AnglerNewsItem = z.infer<typeof anglerNewsItemSchema>

/** Items are validated one by one by the client, so one bad item does not drop the page. */
export const anglerNewsPageSchema = z.object({
  // An empty page comes as `null`, not `[]`.
  items: z.array(z.unknown()).nullable(),
  next_cursor: z.string().nullish(),
})
