import type { Context, ErrorHandler } from 'hono'
import { z } from 'zod'

const BUSY_RETRY_SECONDS = '5'

// A ticker as Angler writes it: letters and digits, with a share class after a dot or a hyphen.
export const tickerSchema = z.string().regex(/^[A-Za-z0-9]{1,6}(?:[.-][A-Za-z])?$/)

/** The `:ticker` of the route, or null when it is not a ticker. */
export function tickerParam(c: Context): string | null {
  const ticker = tickerSchema.safeParse(c.req.param('ticker'))
  return ticker.success ? ticker.data : null
}

/** A comma separated query value as a list of `item`s, one to `max` long; `unique` drops repeats. */
export function csvList<Item>(item: z.ZodType<Item, string>, max: number, { unique = false } = {}) {
  return z
    .string()
    .transform((value) => {
      const parts = value.split(',').map((part) => part.trim())
      return unique ? [...new Set(parts)] : parts
    })
    .pipe(z.array(item).min(1).max(max))
}

/** An upstream that is too busy to take the call is a 503 that says when to ask again; any other error goes on to `next`. */
export function busyErrors(isBusy: (error: unknown) => boolean, next: ErrorHandler): ErrorHandler {
  return (error, c) => {
    if (!isBusy(error)) return next(error, c)
    c.header('retry-after', BUSY_RETRY_SECONDS)
    return c.json({ error: 'busy' }, 503)
  }
}
