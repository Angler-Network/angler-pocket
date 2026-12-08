import type { Health } from '@angler-pocket/shared'
import { Hono } from 'hono'

import { createCoingeckoData } from './coingecko'
import type { Config } from './config'
import { createNewsDeps } from './news/create-deps'
import { createPortfolioDeps } from './portfolio/create-deps'
import { createPortfolioService } from './portfolio/service'
import { rateLimit } from './rate-limit'
import { alertsRoutes } from './routes/alerts'
import { newsRoutes } from './routes/news'
import { portfolioRoutes } from './routes/portfolio'
import { rpcRoutes } from './routes/rpc'

export function createApp(config: Config) {
  const app = new Hono()

  app.use('*', rateLimit(config.rateLimit))

  app.get('/health', (c) => c.json<Health>({ status: 'ok', demo: config.demo }))

  const coingecko = createCoingeckoData(config)
  // The news and portfolio services (and their caches) are shared by the routes that need them.
  const news = createNewsDeps(config, coingecko)
  const portfolioDeps = createPortfolioDeps(config, coingecko, fetch)
  const portfolios = createPortfolioService(config, portfolioDeps.balances, portfolioDeps.market)
  app.route('/', rpcRoutes(config.solanaRpcUrl, config.rpcTimeoutMs))
  app.route('/', portfolioRoutes({ config, coingecko, portfolioDeps, portfolios }))
  app.route('/', newsRoutes(config, coingecko, news))
  app.route('/', alertsRoutes({ config, news, portfolios }))

  return app
}
