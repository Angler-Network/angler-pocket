import { z } from 'zod'

import { solanaAddressSchema } from './schemas'

/** One publication of a story: a news item that Angler files under the story. */
export const publicationSchema = z.object({
  /** The id of the news item at Angler. */
  id: z.string(),
  title: z.string(),
  url: z.httpUrl().nullable(),
  /** The publisher, from the name that Angler gives or the site of the link. */
  source: z.string().nullable(),
  /** The id of the source at Angler. */
  sourceId: z.number().int().nullable(),
  /** The id of the item that this one repeats; null on the first row of a story. Not the canonical id of an entity. */
  canonicalId: z.string().nullable(),
  /** The time that the source gave the item (UTC). */
  publishedAt: z.iso.datetime(),
})
export type Publication = z.infer<typeof publicationSchema>

/** What the answer covers, so the screen can say what was searched. */
export const firstPublicationScopeSchema = z.object({
  /** The news of this many hours before the request was read. */
  hours: z.number().int().positive(),
  /** The language of the news that was read. */
  language: z.string(),
})
export type FirstPublicationScope = z.infer<typeof firstPublicationScopeSchema>

/**
 * The move of the token of the stock from the first publication to now, from one pool: the close of the last completed
 * minute before the first publication and the close of the latest completed minute.
 */
export const firstPublicationMoveSchema = z.object({
  mint: solanaAddressSchema,
  /** Our calculation: 100 x (priceNowUsd / priceAtFirstUsd - 1). */
  changePct: z.number(),
  /** The price of one share-equivalent token (after the multiplier of that minute) at `atFirstAt`. */
  priceAtFirstUsd: z.number().positive(),
  priceNowUsd: z.number().positive(),
  /** The end of the minute whose close is `priceAtFirstUsd`: the last minute with a trade before the first publication. */
  atFirstAt: z.iso.datetime(),
  /** The end of the minute whose close is `priceNowUsd`. */
  nowAt: z.iso.datetime(),
})
export type FirstPublicationMove = z.infer<typeof firstPublicationMoveSchema>

const matchedSchema = z.object({
  status: z.literal('matched'),
  scope: firstPublicationScopeSchema,
  /** The stock that the story is about, as the board lists it. */
  ticker: z.string(),
  company: z.string(),
  /** The item of the shared link. */
  shared: publicationSchema,
  /** The oldest publication of the story, by `publishedAt`; it can be `shared` itself. */
  earliest: publicationSchema,
  /** Every publication that Angler files under the story, oldest first. */
  publications: z.array(publicationSchema).min(1),
  /** Null when the price cannot be compared; the story still shows. */
  move: firstPublicationMoveSchema.nullable(),
  /** The attribution of the data of `move`. */
  source: z.string(),
})

/**
 * What Angler holds about a shared link. `none`: the link is in no story of a listed stock in the scope. `unavailable`:
 * the answer cannot be given now (demo mode, or the news of the scope is still being read).
 */
export const firstPublicationSchema = z.discriminatedUnion('status', [
  matchedSchema,
  z.object({ status: z.literal('none'), scope: firstPublicationScopeSchema }),
  z.object({ status: z.literal('unavailable') }),
])
export type FirstPublication = z.infer<typeof firstPublicationSchema>
export type FirstPublicationMatched = z.infer<typeof matchedSchema>
