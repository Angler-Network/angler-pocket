import { EARNINGS_TICKERS_MAX, type Health } from '@angler-pocket/shared'
import { Hono, type Context } from 'hono'
import { matchedRoutes } from 'hono/route'

import { createAfterHoursDeps } from './after-hours/create-deps'
import { createAfterHoursService } from './after-hours/service'
import { createCoingeckoData } from './coingecko'
import { noReferencePrices } from './coingecko/reference-prices'
import { withOrigin } from './coingecko/usage'
import { createEarningsDeps } from './earnings/create-deps'
import { createEarningsService } from './earnings/service'
import { loadIdentityFiles } from './identity/files'
import type { Config } from './config'
import { loadMarketState } from './market/state'
import { createNewsDeps } from './news/create-deps'
import { createPortfolioDeps } from './portfolio/create-deps'
import { createPortfolioService } from './portfolio/service'
import { rateLimit } from './rate-limit'
import { createLiveStockGuard } from './stock-guard/guard'
import { afterHoursRoutes } from './routes/after-hours'
import { alertsRoutes } from './routes/alerts'
import { earningsRoutes } from './routes/earnings'
import { identityRoutes } from './routes/identity'
import { newsRoutes } from './routes/news'
import { portfolioRoutes } from './routes/portfolio'
import { rpcRoutes } from './routes/rpc'
import { stocksRoutes } from './routes/stocks'
import { createSwapDeps, swapRoutes } from './routes/swap'
import { createLiveSources } from './sources'

export function createApp(config: Config) {
  const app = new Hono()

  app.use('*', rateLimit(config.rateLimit))
  // Every Coingecko call of a request is counted for the route pattern that serves it.
  app.use('*', (c, next) => {
    const handler = matchedRoutes(c as Context).findLast((route) => route.method !== 'ALL')
    return withOrigin(`${c.req.method} ${handler?.path ?? 'unmatched'}`, next)
  })

  app.get('/health', (c) => c.json<Health>({ status: 'ok', demo: config.demo, commit: config.commit }))

  const coingecko = createCoingeckoData(config)
  const sources = config.demo ? null : createLiveSources(config)
  // The news and portfolio services (and their caches) are shared by the routes that need them.
  const news = createNewsDeps(config, coingecko, sources)
  const portfolioDeps = createPortfolioDeps(config, coingecko, fetch)
  const portfolios = createPortfolioService(config, portfolioDeps.balances, portfolioDeps.market)
  // A missing or invalid sessions file or recording fails the start here, not a request.
  const marketState = loadMarketState()
  const afterHours = createAfterHoursService(config, createAfterHoursDeps(config, coingecko, sources), marketState)
  app.route('/', afterHoursRoutes(afterHours))
  const earnings = createEarningsService(
    EARNINGS_TICKERS_MAX,
    createEarningsDeps(coingecko, sources),
    marketState,
    config.afterHours,
  )
  app.route('/', earningsRoutes(earnings, EARNINGS_TICKERS_MAX))
  app.route('/', identityRoutes(loadIdentityFiles()))
  app.route(
    '/',
    stocksRoutes((ticker) => (sources === null ? Promise.resolve(null) : sources.reference.venues(ticker))),
  )
  app.route('/', rpcRoutes(config.solanaRpcUrl, config.rpcTimeoutMs))
  app.route('/', portfolioRoutes({ config, coingecko, portfolioDeps, portfolios }))
  app.route('/', newsRoutes(config, news))
  app.route('/', alertsRoutes({ config, news, portfolios }))
  app.route(
    '/',
    swapRoutes(
      config,
      createSwapDeps(
        config,
        sources,
        createLiveStockGuard(config, coingecko, sources?.reference.prices ?? noReferencePrices),
      ),
    ),
  )

  return app
}
