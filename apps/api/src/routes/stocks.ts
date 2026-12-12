import type { StockVenues, StockVenuesResponse } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import { upstreamErrors } from './errors'

// A ticker as Angler writes it: letters and digits, with a share class after a dot or a hyphen.
const tickerSchema = z.string().regex(/^[A-Za-z0-9]{1,6}(?:[.-][A-Za-z])?$/)

/** The venues that a tokenized stock trades on now. `venues` is null in demo mode: the recording has none. */
export function stocksRoutes(venues: (ticker: string) => Promise<StockVenues | null>) {
  const routes = new Hono()

  routes.onError(upstreamErrors)

  routes.get('/stocks/:ticker/venues', async (c) => {
    const ticker = tickerSchema.safeParse(c.req.param('ticker'))
    if (!ticker.success) return c.json({ error: 'invalid_ticker' }, 400)
    return c.json<StockVenuesResponse>({ ticker: ticker.data, venues: await venues(ticker.data) })
  })

  return routes
}
