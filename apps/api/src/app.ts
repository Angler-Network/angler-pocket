import type { Health } from '@angler-pocket/shared'
import { Hono } from 'hono'

import { createCoingeckoData } from './coingecko'
import type { Config } from './config'
import { createNewsDeps } from './news/create-deps'
import { createPortfolioDeps } from './portfolio/create-deps'
import { createPortfolioService } from './portfolio/service'
import { createRateLimiter, rateLimit } from './rate-limit'
import { alertsRoutes } from './routes/alerts'
import { newsRoutes } from './routes/news'
import { portfolioRoutes } from './routes/portfolio'
import { rpcRoutes } from './routes/rpc'

export function createApp(config: Config) {
  const app = new Hono()

  // /health is the probe of the host and is not limited. /rpc has its own, stricter counter.
  const { windowMs, maxRequests, rpcMaxRequests, proxyHops } = config.rateLimit
  app.use('/rpc', rateLimit(createRateLimiter(windowMs, rpcMaxRequests), proxyHops))
  const general = rateLimit(createRateLimiter(windowMs, maxRequests), proxyHops)
  app.use('/portfolio/*', general)
  app.use('/tokens/*', general)
  app.use('/news', general)
  app.use('/alerts', general)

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
