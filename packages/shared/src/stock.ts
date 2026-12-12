import { z } from 'zod'

import { afterHoursItemSchema, marketStateSchema } from './after-hours'
import { boardEntrySchema } from './board'
import { nextOpenSchema } from './next-open'

/** One tokenized stock as the board shows it, with the stories since the last close, newest first. */
export const stockSchema = z.object({
  stock: boardEntrySchema,
  stories: z.array(afterHoursItemSchema),
  market: marketStateSchema,
  /** The instant that the prices and moves are for: now, or the recording time in demo mode. */
  asOf: z.iso.datetime(),
  /** The estimate of the next open, or why there is none, with the track record. The ticker, the time and the market are the ones above. */
  nextOpen: nextOpenSchema.omit({ ticker: true, asOf: true, market: true }),
  /** Who the price data is from; show it wherever the numbers are shown. */
  source: z.string(),
})
export type Stock = z.infer<typeof stockSchema>
