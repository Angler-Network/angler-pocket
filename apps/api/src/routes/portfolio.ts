import { ohlcvTimeframeSchema, solanaAddressSchema, type OhlcvCandle, type Portfolio } from '@angler-pocket/shared'
import { Hono } from 'hono'

import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import { createPortfolioDeps, type PortfolioDeps } from '../portfolio/create-deps'
import { createPortfolioService, type PortfolioService } from '../portfolio/service'
import { UpstreamError, type Fetch } from '../upstream'

type PortfolioRoutesDeps = {
  config: Config
  coingecko: CoingeckoData
  fetchImpl?: Fetch
  /** Shared with the alerts route, so a wallet is read once per cache window. */
  portfolioDeps?: PortfolioDeps
  portfolios?: PortfolioService
}

const DEFAULT_TIMEFRAME = ohlcvTimeframeSchema.enum['24h']

export function portfolioRoutes({
  config,
  coingecko,
  fetchImpl = fetch,
  portfolioDeps,
  portfolios,
}: PortfolioRoutesDeps) {
  const { balances, market } = portfolioDeps ?? createPortfolioDeps(config, coingecko, fetchImpl)
  const wallets = portfolios ?? createPortfolioService(config, balances, market)

  const routes = new Hono()

  routes.onError((error, c) => {
    if (error instanceof UpstreamError) {
      console.warn(error.message, error.cause instanceof Error ? `(${error.cause.name}: ${error.cause.message})` : '')
      return c.json({ error: 'upstream_unavailable' }, 502)
    }
    throw error
  })

  routes.get('/portfolio/:wallet', async (c) => {
    const wallet = solanaAddressSchema.safeParse(c.req.param('wallet'))
    if (!wallet.success) return c.json({ error: 'invalid_wallet' }, 400)
    return c.json<Portfolio>(await wallets.get(wallet.data))
  })

  routes.get('/tokens/:mint/ohlcv', async (c) => {
    const mint = solanaAddressSchema.safeParse(c.req.param('mint'))
    const timeframe = ohlcvTimeframeSchema.default(DEFAULT_TIMEFRAME).safeParse(c.req.query('timeframe'))
    if (!mint.success) return c.json({ error: 'invalid_mint' }, 400)
    if (!timeframe.success) return c.json({ error: 'invalid_timeframe' }, 400)
    const candles = await market.candles(mint.data, timeframe.data)
    if (candles === null) return c.json({ error: 'no_market' }, 404)
    return c.json<OhlcvCandle[]>(candles)
  })

  return routes
}
