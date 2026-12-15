import { EARNINGS_TICKERS_MAX, type Health } from '@angler-pocket/shared'
import { Hono, type Context } from 'hono'
import { matchedRoutes } from 'hono/route'

import { createAfterHoursDeps } from './wiring/after-hours'
import { createBoardService } from './after-hours/board/board'
import { createAfterHoursService } from './after-hours/service'
import { createStockDetail } from './after-hours/stock-detail'
import { createStockSearch } from './after-hours/stock-search'
import { createStockVersions } from './after-hours/versions/stock-versions'
import { createVersionComparison } from './after-hours/versions/version-comparison'
import { createCoingeckoData } from './coingecko'
import { createLandingMarket } from './landing/landing-market'
import { landingSite } from './routes/site/landing'
import { createLatestApk } from './landing/release'
import { createGithubStars } from './landing/stars'
import { createLiveFirstPublication } from './first-publication/create-deps'
import { noReferencePrices } from './ticker-map/reference-prices'
import { withOrigin } from './coingecko/usage'
import { createEarningsDeps } from './wiring/earnings'
import { createEarningsService } from './earnings/service'
import { createNextOpenService } from './after-hours/next-open'
import { loadGapModel } from './gap/model'
import { createTrackRecords } from './gap/grade-record'
import { loadIdentityFiles } from './routes/site/identity-files'
import type { Config } from './core/config'
import { loadSessions } from './market/sessions'
import { loadMarketState } from './market/state'
import { createNewsDeps } from './wiring/news'
import { createPortfolioDeps } from './wiring/portfolio'
import { createPortfolioService } from './portfolio/service'
import { rateLimit } from './core/rate-limit'
import { createLiveStockGuard } from './stock-guard/guard'
import { afterHoursRoutes } from './routes/market/after-hours'
import { firstPublicationRoutes } from './routes/market/first-publication'
import { alertsRoutes } from './routes/wallet/alerts'
import { earningsRoutes } from './routes/market/earnings'
import { discoveryRoutes } from './routes/site/discovery'
import { routeNotFound, unhandledError } from './routes/errors'
import { identityRoutes } from './routes/site/identity'
import { newsRoutes } from './routes/market/news'
import { portfolioRoutes } from './routes/wallet/portfolio'
import { rpcRoutes } from './routes/wallet/rpc'
import { smartWalletsRoutes } from './routes/wallet/smart-wallets'
import { stocksRoutes } from './routes/market/stocks'
import { createSwapDeps, swapRoutes } from './routes/wallet/swap'
import { createSmartWalletsDeps } from './wiring/smart-wallets'
import { createLiveSources } from './wiring/live-sources'

export function createApp(config: Config) {
  const app = new Hono()

  app.notFound(routeNotFound)
  app.onError(unhandledError)
  app.use('*', rateLimit(config.rateLimit))
  // Requests for the landing host get the one-page site of the app; every other request is the API.
  // The page reads the board and the feed built below; it asks for them only when a visitor comes.
  const landingMarket = createLandingMarket(
    { board: () => board.board(), feed: () => afterHours.feed() },
    config.landing,
  )
  app.use('*', landingSite(config.landing, createLatestApk(config), landingMarket, createGithubStars(config)))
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
  const afterHoursDeps = createAfterHoursDeps(config, coingecko, sources)
  const afterHours = createAfterHoursService(config, afterHoursDeps, marketState)
  const board = createBoardService(config, afterHoursDeps, () => afterHours.feed(), marketState)
  app.route('/', discoveryRoutes(config))
  app.route('/', afterHoursRoutes(afterHours, board))
  const earnings = createEarningsService(
    EARNINGS_TICKERS_MAX,
    createEarningsDeps(coingecko, sources),
    marketState,
    config.afterHours,
  )
  app.route('/', earningsRoutes(earnings, EARNINGS_TICKERS_MAX))
  app.route('/', identityRoutes(loadIdentityFiles()))
  const venues = (ticker: string) => (sources === null ? Promise.resolve(null) : sources.reference.venues(ticker))
  const nextOpen = createNextOpenService(config.gap, {
    board: () => board.board(),
    bellCandle: (mint, startsAt) => afterHoursDeps.bellCandle(mint, startsAt),
    model: loadGapModel(),
    trackRecords: createTrackRecords({
      url: config.demo ? undefined : config.gap.logUrl,
      ttlSeconds: config.gap.logTtlSeconds,
      lookbackDays: config.gap.logLookbackDays,
      opens: loadSessions().exchanges.XNYS.map((session) => session.open),
      timeoutMs: config.upstreamTimeoutMs,
    }),
  })
  app.route(
    '/',
    stocksRoutes(
      createStockSearch(afterHoursDeps, board, config.afterHours.searchLimit),
      venues,
      createStockDetail(
        () => board.board(),
        () => afterHours.feed(),
        nextOpen,
      ),
      createStockVersions(afterHoursDeps, config.afterHours),
      nextOpen,
      createVersionComparison(afterHoursDeps, config.afterHours),
    ),
  )
  app.route('/', rpcRoutes(config.solanaRpcUrl, config.rpcTimeoutMs))
  app.route('/', portfolioRoutes({ config, coingecko, portfolioDeps, portfolios }))
  app.route('/', newsRoutes(config, news))
  app.route(
    '/',
    firstPublicationRoutes(
      sources === null ? null : createLiveFirstPublication(config, coingecko, () => board.board()),
    ),
  )
  app.route('/', smartWalletsRoutes(config, createSmartWalletsDeps(config, coingecko, sources, news)))
  app.route('/', alertsRoutes({ config, news, portfolios, stories: () => afterHours.feed() }))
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
