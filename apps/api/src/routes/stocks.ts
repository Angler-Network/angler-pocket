import type {
  NextOpen,
  Stock,
  StockSearch as StockSearchResponse,
  StockVenues,
  StockVenuesResponse,
  StockVersions,
  VersionComparison,
} from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import type { StockSearch } from '../after-hours/stock-search'
import type { NextOpenService } from '../after-hours/next-open'
import { marketErrors } from './errors'

// A ticker as Angler writes it: letters and digits, with a share class after a dot or a hyphen.
const tickerSchema = z.string().regex(/^[A-Za-z0-9]{1,6}(?:[.-][A-Za-z])?$/)

const MAX_QUERY_LENGTH = 40

// The time of a headline, as the feed writes it.
const sinceSchema = z.iso.datetime()

/**
 * The search over the tokenized stocks, one stock with its stories, the venues that a stock trades on now (`venues` is null
 * in demo mode: the recording has none), its tokenized versions, how two of them moved since a headline and the estimate
 * of its next open.
 */
export function stocksRoutes(
  search: StockSearch,
  venues: (ticker: string) => Promise<StockVenues | null>,
  stockOf: (ticker: string) => Promise<Stock | null>,
  versions: (ticker: string) => Promise<StockVersions | null>,
  nextOpen: NextOpenService,
  comparison: (ticker: string, since: Date) => Promise<VersionComparison | null>,
) {
  const routes = new Hono()

  routes.onError(marketErrors)

  routes.get('/stocks/search', async (c) => {
    const query = z.string().trim().min(1).max(MAX_QUERY_LENGTH).safeParse(c.req.query('q'))
    if (!query.success) return c.json({ error: 'invalid_query' }, 400)
    return c.json<StockSearchResponse>({ results: await search.search(query.data) })
  })

  routes.get('/stocks/:ticker', async (c) => {
    const ticker = tickerSchema.safeParse(c.req.param('ticker'))
    if (!ticker.success) return c.json({ error: 'invalid_ticker' }, 400)
    const stock = await stockOf(ticker.data)
    if (stock === null) return c.json({ error: 'unknown_ticker' }, 404)
    return c.json<Stock>(stock)
  })

  routes.get('/stocks/:ticker/venues', async (c) => {
    const ticker = tickerSchema.safeParse(c.req.param('ticker'))
    if (!ticker.success) return c.json({ error: 'invalid_ticker' }, 400)
    return c.json<StockVenuesResponse>({ ticker: ticker.data, venues: await venues(ticker.data) })
  })

  routes.get('/stocks/:ticker/versions', async (c) => {
    const ticker = tickerSchema.safeParse(c.req.param('ticker'))
    if (!ticker.success) return c.json({ error: 'invalid_ticker' }, 400)
    const found = await versions(ticker.data)
    if (found === null) return c.json({ error: 'unknown_ticker' }, 404)
    return c.json<StockVersions>(found)
  })

  routes.get('/stocks/:ticker/comparison', async (c) => {
    const ticker = tickerSchema.safeParse(c.req.param('ticker'))
    if (!ticker.success) return c.json({ error: 'invalid_ticker' }, 400)
    const since = sinceSchema.safeParse(c.req.query('since'))
    if (!since.success) return c.json({ error: 'invalid_since' }, 400)
    const found = await comparison(ticker.data, new Date(since.data))
    if (found === null) return c.json({ error: 'unknown_ticker' }, 404)
    return c.json<VersionComparison>(found)
  })

  routes.get('/stocks/:ticker/next-open', async (c) => {
    const ticker = tickerSchema.safeParse(c.req.param('ticker'))
    if (!ticker.success) return c.json({ error: 'invalid_ticker' }, 400)
    const answer = await nextOpen(ticker.data)
    return answer === null ? c.json({ error: 'not_on_board' }, 404) : c.json<NextOpen>(answer)
  })

  return routes
}
