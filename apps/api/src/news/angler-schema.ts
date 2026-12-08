import { z } from 'zod'

export const anglerNewsItemSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  url: z.url().optional(),
  lang: z.string().optional(),
  importance_score: z.number().int().min(0).max(100),
  coins: z.array(z.string()).optional(),
  summary_short: z.string().optional(),
  source_name: z.string().optional(),
  published_at: z.iso.datetime({ offset: true }),
  translations: z.object({ en: z.object({ title: z.string().optional() }).optional() }).optional(),
})
export type AnglerNewsItem = z.infer<typeof anglerNewsItemSchema>

export const anglerNewsPageSchema = z.object({
  // An empty page comes as `null`, not `[]`.
  items: z.array(anglerNewsItemSchema).nullable(),
})
