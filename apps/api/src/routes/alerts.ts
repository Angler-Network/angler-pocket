import { alertsSchema, solanaAddressSchema, type Alerts } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import { createAlertsService } from '../alerts/service'
import { createHeldTokens } from '../alerts/held-tokens'
import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import { createNewsDeps } from '../news/create-deps'
import { createPortfolioService } from '../portfolio/service'
import { createBalanceReader } from '../solana/balances'
import { UpstreamError, type Fetch } from '../upstream'

const querySchema = z.object({
  wallet: solanaAddressSchema,
  since: z.iso.datetime().transform((value) => new Date(value)),
})

type AlertsRoutesDeps = { config: Config; coingecko: CoingeckoData; fetchImpl?: Fetch }

export function alertsRoutes({ coingecko, config, fetchImpl = fetch }: AlertsRoutesDeps) {
  const balances = createBalanceReader({ url: config.solanaRpcUrl, timeoutMs: config.rpcTimeoutMs }, fetchImpl)
  const portfolios = createPortfolioService(config, balances, coingecko.market)
  const alerts = createAlertsService({
    news: createNewsDeps(config, coingecko),
    heldTokens: createHeldTokens(config, portfolios),
    maxMints: config.news.maxMints,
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
    const query = querySchema.safeParse(c.req.query())
    if (!query.success) return c.json({ error: 'invalid_query' }, 400)
    const items = await alerts.alertsFor(query.data.wallet, query.data.since)
    return c.json<Alerts>(alertsSchema.parse({ items }))
  })

  return routes
}
