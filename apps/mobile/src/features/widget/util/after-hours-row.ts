import { z } from 'zod'

const marketSchema = z.object({
  exchange: z.string(),
  isOpen: z.boolean(),
  lastCloseAt: z.string(),
  nextOpenAt: z.string(),
  /** The close of today's session while the exchange is open: "closes in 3h". A snapshot saved before this has none. */
  nextCloseAt: z.string().optional(),
})

export const afterHoursRowSchema = z.object({
  /** The Angler news id of the newest story, for the link into the app; null for a stock with no story (a top mover). */
  id: z.string().nullable(),
  ticker: z.string(),
  /** The move since the last close of the exchange (`closeAt`); a snapshot saved before this field has none until it refreshes. */
  moveSinceLastClosePct: z.number().nullable().default(null),
  /** The move during today's session, shown while the exchange is open; null when it cannot be measured. A snapshot saved before this has none. */
  moveSessionPct: z.number().nullable().default(null),
  /** The price of one share-equivalent of the token now; a snapshot saved before this field has none until it refreshes. */
  priceUsd: z.number().nullable().default(null),
  /** False for a stock that only fills the widget (a top mover), true for one the user follows or holds. */
  followed: z.boolean().default(true),
  /** The estimate of the next open in percent, from the API; null while the exchange is open or when there is none. A snapshot saved before this has none. */
  nextOpenGapPct: z.number().nullable().default(null),
  closeAt: z.string(),
  market: marketSchema,
})
export type AfterHoursRow = z.infer<typeof afterHoursRowSchema>
