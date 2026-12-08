import type { Health } from '@angler-pocket/shared'
import { Hono } from 'hono'

import { createAfterHoursDeps } from './after-hours/create-deps'
import { createAfterHoursService } from './after-hours/service'
import { createCoingeckoData } from './coingecko'
import { createEarningsDeps } from './earnings/create-deps'
import { createEarningsService } from './earnings/service'
import type { Config } from './config'
import { loadMarketState } from './market/state'
import { createNewsDeps } from './news/create-deps'
import { createPortfolioDeps } from './portfolio/create-deps'
import { createPortfolioService } from './portfolio/service'
import { rateLimit } from './rate-limit'
import { afterHoursRoutes } from './routes/after-hours'
import { alertsRoutes } from './routes/alerts'
import { earningsRoutes } from './routes/earnings'
import { newsRoutes } from './routes/news'
import { portfolioRoutes } from './routes/portfolio'
import { rpcRoutes } from './routes/rpc'
import { swapRoutes } from './routes/swap'
import { createLiveSources } from './sources'

export function createApp(config: Config) {
  const app = new Hono()

  app.use('*', rateLimit(config.rateLimit))

  app.get('/health', (c) => c.json<Health>({ status: 'ok', demo: config.demo }))

  const coingecko = createCoingeckoData(config)
  // The news and portfolio services (and their caches) are shared by the routes that need them.
  const news = createNewsDeps(config, coingecko)
  const portfolioDeps = createPortfolioDeps(config, coingecko, fetch)
  const portfolios = createPortfolioService(config, portfolioDeps.balances, portfolioDeps.market)
  // A missing or invalid sessions file or recording fails the start here, not a request.
  const marketState = loadMarketState()
  const sources = config.demo ? null : createLiveSources(config)
  const afterHours = createAfterHoursService(config, createAfterHoursDeps(config, coingecko, sources), marketState)
  app.route('/', afterHoursRoutes(afterHours))
  const earnings = createEarningsService(
    config.earnings.maxTickers,
    createEarningsDeps(coingecko, sources),
    marketState,
  )
  app.route('/', earningsRoutes(earnings, config.earnings.maxTickers))
  app.route('/', rpcRoutes(config.solanaRpcUrl, config.rpcTimeoutMs))
  app.route('/', portfolioRoutes({ config, coingecko, portfolioDeps, portfolios }))
  app.route('/', newsRoutes(config, coingecko, news))
  app.route('/', alertsRoutes({ config, news, portfolios }))
  app.route('/', swapRoutes(config))

  return app
}
