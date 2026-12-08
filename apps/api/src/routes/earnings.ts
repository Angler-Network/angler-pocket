import type { EarningsEvents } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import type { EarningsService } from '../earnings/service'
import { SecBusyError } from '../sec/client'
import { marketErrors } from './errors'

// A ticker as Angler writes it: letters and digits, with a share class after a dot or a hyphen.
const tickerSchema = z.string().regex(/^[A-Za-z0-9]{1,6}(?:[.-][A-Za-z])?$/)

export function earningsRoutes(service: EarningsService, maxTickers: number) {
  const tickersSchema = z
    .string()
    .transform((value) => value.split(',').map((ticker) => ticker.trim()))
    .pipe(z.array(tickerSchema).min(1).max(maxTickers))
  const routes = new Hono()

  routes.onError((error, c) => {
    if (error instanceof SecBusyError) {
      c.header('retry-after', '5')
      return c.json({ error: 'busy' }, 503)
    }
    return marketErrors(error, c)
  })

  routes.get('/earnings-events', async (c) => {
    const tickers = tickersSchema.safeParse(c.req.query('tickers') ?? '')
    if (!tickers.success) return c.json({ error: 'invalid_query' }, 400)
    return c.json<EarningsEvents>(await service.events(tickers.data))
  })

  return routes
}
