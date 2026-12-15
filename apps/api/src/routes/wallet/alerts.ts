import { alertsSchema, solanaAddressSchema, type AfterHoursFeed, type Alerts } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import { createHeldTokens } from '../../alerts/held-tokens'
import { createAlertsService } from '../../alerts/service'
import type { Config } from '../../core/config'
import type { NewsDeps } from '../../news/service'
import type { PortfolioService } from '../../portfolio/service'
import { upstreamErrors } from '../errors'

const sinceSchema = z.iso.datetime().transform((value) => new Date(value))

type AlertsRoutesDeps = {
  config: Config
  news: NewsDeps
  portfolios: PortfolioService
  stories: () => Promise<AfterHoursFeed>
}

export function alertsRoutes({ config, news, portfolios, stories }: AlertsRoutesDeps) {
  const alerts = createAlertsService({
    news,
    stories,
    heldTokens: createHeldTokens(portfolios),
    maxTokens: config.portfolio.maxTokens,
    maxMints: config.news.maxMints,
    minImportance: config.alerts.minImportance,
  })
  const routes = new Hono()

  routes.onError(upstreamErrors)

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
