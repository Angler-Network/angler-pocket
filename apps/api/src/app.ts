import type { Health } from '@angler-pocket/shared'
import { Hono } from 'hono'

import type { Config } from './config'
import { portfolioRoutes } from './routes/portfolio'
import { rpcRoutes } from './routes/rpc'

export function createApp(config: Config) {
  const app = new Hono()

  app.get('/health', (c) => c.json<Health>({ status: 'ok', demo: config.demo }))

  app.route('/', rpcRoutes(config.solanaRpcUrl, config.rpcTimeoutMs))
  app.route('/', portfolioRoutes(config))

  return app
}
