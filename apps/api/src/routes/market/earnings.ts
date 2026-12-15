import type { EarningsEvents } from '@angler-pocket/shared'
import { Hono } from 'hono'

import type { EarningsService } from '../../earnings/service'
import { SecBusyError } from '../../sec/client'
import { marketErrors } from '../errors'
import { busyErrors, csvList, tickerSchema } from '../request'

export function earningsRoutes(service: EarningsService, maxTickers: number) {
  const tickersSchema = csvList(tickerSchema, maxTickers)
  const routes = new Hono()

  routes.onError(busyErrors((error) => error instanceof SecBusyError, marketErrors))

  routes.get('/earnings-events', async (c) => {
    const tickers = tickersSchema.safeParse(c.req.query('tickers') ?? '')
    if (!tickers.success) return c.json({ error: 'invalid_query' }, 400)
    return c.json<EarningsEvents>(await service.events(tickers.data))
  })

  return routes
}
