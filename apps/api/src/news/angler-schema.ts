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

// A coin that Angler cannot resolve has no symbol. It still counts as a tag of the item, so a roundup that tags it is seen.
const coinEntitySchema = z.object({
  type: z.literal('coin'),
  symbol: z.string().min(1).nullish(),
  confidence: z.number(),
})

/** An item with the coins that Angler tagged it with, each with its confidence; a tag that does not fit is dropped. */
export const anglerTaggedItemSchema = anglerNewsItemSchema.extend({
  entities: z
    .array(z.unknown())
    .nullish()
    .transform((entities) =>
      (entities ?? []).flatMap((entity) => {
        const parsed = coinEntitySchema.safeParse(entity)
        return parsed.success ? [parsed.data] : []
      }),
    ),
})

/** Items are validated one by one by the client, so one bad item does not drop the page. */
export const anglerNewsPageSchema = z.object({
  // An empty page comes as `null`, not `[]`.
  items: z.array(z.unknown()).nullable(),
  next_cursor: z.string().nullish(),
})
