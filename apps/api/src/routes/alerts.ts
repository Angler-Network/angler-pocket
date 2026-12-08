import { alertsSchema, solanaAddressSchema, type Alerts } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import { createHeldTokens } from '../alerts/held-tokens'
import { createAlertsService } from '../alerts/service'
import type { Config } from '../config'
import type { NewsDeps } from '../news/service'
import type { PortfolioService } from '../portfolio/service'
import { UpstreamError } from '../upstream'

const sinceSchema = z.iso.datetime().transform((value) => new Date(value))

type AlertsRoutesDeps = { config: Config; news: NewsDeps; portfolios: PortfolioService }

export function alertsRoutes({ config, news, portfolios }: AlertsRoutesDeps) {
  const alerts = createAlertsService({
    news,
    heldTokens: createHeldTokens(config, portfolios),
    maxTokens: config.portfolio.maxTokens,
    maxMints: config.news.maxMints,
    minImportance: config.alerts.minImportance,
  })
  const routes = new Hono()

  routes.onError((error, c) => {
    if (error instanceof UpstreamError) {
      console.warn(error.message, error.cause instanceof Error ? `(${error.cause.name}: ${error.cause.message})` : '')
      return c.json({ error: 'upstream_unavailable' }, 502)
    }
    throw error
  })

  routes.get('/alerts', async (c) => {
    const wallet = solanaAddressSchema.safeParse(c.req.query('wallet'))
    const since = sinceSchema.safeParse(c.req.query('since'))
    if (!wallet.success) return c.json({ error: 'invalid_wallet' }, 400)
    if (!since.success) return c.json({ error: 'invalid_query' }, 400)
    const items = await alerts.alertsFor(wallet.data, since.data)
    return c.json<Alerts>(alertsSchema.parse({ items }))
  })

  return routes
}
