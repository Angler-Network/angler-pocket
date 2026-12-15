import { ohlcvTimeframeSchema, solanaAddressSchema, type OhlcvCandle, type Portfolio } from '@angler-pocket/shared'
import { Hono } from 'hono'

import type { PortfolioMarket } from '../../demo/portfolio-market'
import type { PortfolioService } from '../../portfolio/service'
import { upstreamErrors } from '../errors'

type PortfolioRoutesDeps = {
  market: PortfolioMarket
  /** Shared with the alerts route, so a wallet is read once per cache window. */
  portfolios: PortfolioService
}

const DEFAULT_TIMEFRAME = ohlcvTimeframeSchema.enum['24h']

export function portfolioRoutes({ market, portfolios }: PortfolioRoutesDeps) {
  const routes = new Hono()

  routes.onError(upstreamErrors)

  routes.get('/portfolio/:wallet', async (c) => {
    const wallet = solanaAddressSchema.safeParse(c.req.param('wallet'))
    if (!wallet.success) return c.json({ error: 'invalid_wallet' }, 400)
    return c.json<Portfolio>(await portfolios.get(wallet.data))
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
