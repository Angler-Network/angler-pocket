import type { Health } from '@angler-pocket/shared'
import { Hono } from 'hono'

import { createCoingeckoData } from './coingecko'
import type { Config } from './config'
import { alertsRoutes } from './routes/alerts'
import { newsRoutes } from './routes/news'
import { portfolioRoutes } from './routes/portfolio'
import { rpcRoutes } from './routes/rpc'

export function createApp(config: Config) {
  const app = new Hono()

  app.get('/health', (c) => c.json<Health>({ status: 'ok', demo: config.demo }))

  const coingecko = createCoingeckoData(config)
  app.route('/', rpcRoutes(config.solanaRpcUrl, config.rpcTimeoutMs))
  app.route('/', portfolioRoutes({ config, coingecko }))
  app.route('/', newsRoutes(config, coingecko))
  app.route('/', alertsRoutes({ config, coingecko }))

  return app
}
